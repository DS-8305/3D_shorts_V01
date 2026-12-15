import { ffmpegPath } from './media-tools.mjs';
import { spawn } from 'node:child_process';
import { dirname } from 'node:path';
import { realpath,stat } from 'node:fs/promises';
import { captureFrames } from './capture.mjs';
import { writePcm } from './pcm.mjs';

function encoderError(code,signal,stderr,cause) {
  const message=stderr.trim() || cause?.message || signal || '종료 코드 '+code;
  return Object.assign(new Error('FFmpeg 인코딩 실패 · '+message,{cause}),{exitCode:code,signal,stderr});
}

export async function encodeMovie(job,source=captureFrames,pcm,signal,
  {ffmpeg=ffmpegPath()}={}) {
  const {width,height,fps,frameCount}=job.profile;
  if (!job.formats.includes('mp4') || width%2 || height%2) {
    throw new RangeError('MP4 형식과 짝수 너비·높이를 확인하세요.');
  }
  signal?.throwIfAborted();
  pcm ??=await writePcm(job);
  if (dirname(await realpath(pcm.path))!==job.work || pcm.rate!==48000 || pcm.channels!==2
    || pcm.samples!==Math.round(frameCount*48000/fps) || (await stat(pcm.path)).size!==pcm.samples*8) {
    throw new RangeError('작업 전용 48kHz 스테레오 PCM의 위치와 길이를 확인하세요.');
  }
  const file=await job.scratch('mp4');
  const args=[
    '-nostdin','-hide_banner','-loglevel','error','-xerror','-n',
    '-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0',
    '-f','f32le','-ar','48000','-ac','2','-i',pcm.path,
    '-map','0:v:0','-map','1:a:0',
    '-vf','scale=in_range=full:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,format=yuv420p,'+
      'setparams=range=limited:color_primaries=bt709:color_trc=bt709:colorspace=bt709',
    '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
    '-c:v','libx264','-preset','fast','-crf','15','-threads','6','-pix_fmt','yuv420p',
    '-c:a','aac','-ar','48000','-ac','2','-b:a','192k','-movflags','+faststart',file,
  ];
  signal?.throwIfAborted();
  const child=spawn(ffmpeg,args,{windowsHide:true,stdio:['pipe','ignore','pipe']});
  let stderr='',launchError,pipeError,sourceError,count=0;
  child.stderr.setEncoding('utf8');
  child.stderr.on('data',chunk=>{stderr+=chunk;});
  child.on('error',err=>{launchError=err;});
  child.stdin.on('error',err=>{pipeError=err;});
  const ended=new Promise(resolve=>child.once('close',(code,reason)=>resolve({code,reason})));
  const abort=()=>child.kill();
  signal?.addEventListener('abort',abort,{once:true});
  try {
    await source(job,async frame=>{
      signal?.throwIfAborted();
      if (launchError || pipeError) throw launchError || pipeError;
      if (frame.index!==count || frame.width!==width || frame.height!==height || count>=frameCount) {
        throw new Error('인코더 입력 번호 또는 크기 불일치 · '+count);
      }
      // Await the write callback even when the pipe is below its high-water mark.
      await new Promise((resolve,reject)=>child.stdin.write(frame.bytes,error=>error ? reject(error) : resolve()));
      count++;
    },signal);
  } catch (error) {
    sourceError=error;
    if (!pipeError && !launchError && error.code!=='EPIPE') child.kill();
  } finally { child.stdin.end(); }
  const {code,reason}=await ended;
  signal?.removeEventListener('abort',abort);
  signal?.throwIfAborted();
  if (sourceError && !launchError && !pipeError && sourceError.code!=='EPIPE') throw sourceError;
  if (code!==0 || launchError || pipeError) throw encoderError(code,reason,stderr,launchError || pipeError);
  if (sourceError) throw sourceError;
  if (count!==frameCount) throw new Error('인코더에 전체 프레임이 전달되지 않았습니다.');
  return job.save('mp4',file,{width,height,fps,frames:count,exitCode:code,stderr});
}
