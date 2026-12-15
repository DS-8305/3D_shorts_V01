import { failureHint } from './messages.mjs';
import { staging,finalize } from './finalize.mjs';
import { buildPlayer } from './html.mjs';
import { captureFrames } from './capture.mjs';
import { encodeMovie } from './encode.mjs';
import { savePoster } from './poster.mjs';

export async function runExport(job,onProgress=()=>{},signal,options={}) {
  const draft=staging(job);
  const {id,formats,profile}=job;
  const progress=(phase,percent,frames=0)=>onProgress({id,phase,percent,frames,total:profile.frameCount});
  let result;
  try {
    progress('prepare',0);
    signal?.throwIfAborted();
    if (formats.includes('html')) await buildPlayer(draft);
    if (formats.includes('png')) {
      progress('poster',5);
      await savePoster(draft,options.poster,signal);
    }
    if (formats.includes('mp4')) {
      progress('capture',10);
      const capture=options.source ?? captureFrames;
      const source=(current,sink,stop)=>capture(current,async frame=>{
        await sink(frame);
        progress('capture',10+Math.floor((frame.index+1)*76/profile.frameCount),frame.index+1);
        stop?.throwIfAborted();
      },stop).then(stats=>{
        progress('encode',88,profile.frameCount);
        return stats;
      });
      await encodeMovie(draft,source,undefined,signal,options);
    }
    signal?.throwIfAborted();
    progress('verify',94);
    const files=await finalize(job,draft.pending,{...options,signal});
    result={id,status:'complete',files};
  } catch (e) {
    const cancelled=signal?.aborted || e.name==='AbortError';
    result={id,status:cancelled ? 'cancelled':'failed',files:[],
      error:cancelled ? '내보내기를 취소했습니다.' : failureHint(e),
      code:e.code,exitCode:e.exitCode,stderr:e.stderr};
  } finally { await job.close(); }
  progress(result.status,result.status==='complete' ? 100 : 0);
  return result;
}
