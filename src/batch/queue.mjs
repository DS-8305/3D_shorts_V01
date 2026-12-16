import { prepareExport } from '../export/job.mjs';
import { runExport } from '../export/run.mjs';
import { active,log,reason } from './states.mjs';

export function renderJob(folder) {
  return async (item,signal,progress,beforePublish)=>{
    const formats=item.project.output.formats.filter(f=>!item.files.some(file=>file.format===f));
    const job=await prepareExport(item.project,folder,{name:item.name,formats,beforePublish});
    return runExport(job,progress,signal);
  };
}

// A completed format has already passed the single-export verifier. Retain
// only portable metadata. The next attempt can fill missing formats alone.
function portable({format,path,bytes,sha256,verification}) {
  return {format,path,bytes,sha256,verification:{ok:verification?.ok===true}};
}

export async function runQueue(queue,worker,signal,persist=async()=>{},only) {
  if (active.has(queue)) throw Error('이미 진행 중인 대기열입니다.');
  const runtime={};
  active.set(queue,runtime);
  const shutdown=()=>{queue.state='pausing';runtime.controller?.abort();};
  signal?.addEventListener('abort',shutdown,{once:true});
  queue.state='running';
  delete queue.reason;
  try {
    if (signal?.aborted) shutdown();
    for (const job of queue.jobs) {
      if (queue.state!=='running') break;
      if (job.status!=='pending' || (only && !only.includes(job.id))) continue;
      const controller=runtime.controller=new AbortController();
      job.attempt++;
      job.status='running';
      job.progress={phase:'prepare',percent:0};
      await persist(queue);
      const start=performance.now();
      let result;
      try {
        controller.signal.throwIfAborted();
        result=await worker(job,controller.signal,event=>{job.progress=event;},async file=>{
          (job.publishing??=[]).push(portable(file));
          await persist(queue);
          controller.signal.throwIfAborted();
        });
        if (!['complete','failed','cancelled'].includes(result?.status)) throw Error('내보내기 상태를 확인하세요.');
      } catch (e) {
        result={status:controller.signal.aborted?'cancelled':'failed',code:e.code,error:e.message};
      }
      runtime.controller=null;
      delete job.publishing;
      let error='';
      if (result.status==='complete') job.files.push(...result.files.map(portable));
      else if (result.status==='cancelled') error='현재 항목을 취소했습니다.';
      else {
        error=reason({code:result.code,message:result.error});
        if (error.includes('저장 공간이 부족')) {queue.state='held';queue.reason=error;}
      }
      log(job,result.status,error,Math.round(performance.now()-start));
      // Closing the editor is an interruption. An explicit cancel is terminal.
      if (signal?.aborted && result.status==='cancelled') job.status='pending';
      await persist(queue);
    }
    if (queue.state!=='held') queue.state=queue.jobs.some(j=>j.status==='pending')?'paused':'done';
    await persist(queue);
    return queue;
  } finally {
    active.delete(queue);
    signal?.removeEventListener('abort',shutdown);
  }
}
