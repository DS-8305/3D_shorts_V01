import { copyIssues,copyHint } from '../brand/preflight.js';
import { statfs } from 'node:fs/promises';
import { dirname,resolve } from 'node:path';
import { safeName } from '../export/paths.mjs';
import { resolveProfile } from '../project/profile.js';

export async function freeSpace(folder) {
  let path=resolve(folder);
  for (;;) {
    try {
      const {bavail,bsize}=await statfs(path);
      return bavail*bsize;
    } catch (e) {
      if (e.code!=='ENOENT' || dirname(path)===path) throw e;
      path=dirname(path);
    }
  }
}

export function validName(name) {
  try { return safeName(name)===name && !/[\\/]/.test(name); }
  catch { return false; }
}

// The FHD reference run in evidence/products/ten took 34–38 s for 300 frames.
// Extrapolate by pixel and frame count. Keep extra room for the encoder's draft.
export function previewBatch(plan,{freeBytes,missing={},secondsPerFrame=0.125}={}) {
  let bytes=0,seconds=0,peak=0;
  const counts={html:0,png:0,mp4:0},paths=new Map(),issues=[];
  const items=plan.jobs.map(({lines,project:p,name,id})=>{
    const {width,height,frameCount,duration}=resolveProfile(p.output,p.direction.duration);
    const ratio=width*height/(1920*1080);
    const fail=message=>issues.push({lines,message});
    for (const issue of copyIssues(p)) fail(copyHint(issue));
    if (!validName(name)) fail('파일 경로와 이름을 확인하세요. 특수 기호 없이 46자 이내로 입력하세요.');
    const names=p.output.formats.map(f=>{
      counts[f]++;
      if (missing[f]) fail(f.toUpperCase()+' · '+missing[f]);
      const file=name+'.'+f;
      const path=file.toLowerCase();
      if (paths.has(path)) issues.push({lines:[...new Set([...paths.get(path),...lines])],message:'파일명 중복 · '+file});
      paths.set(path,lines);
      if (f==='mp4') {
        const movie=frameCount*64000*ratio;
        bytes+=movie;
        peak=Math.max(peak,movie+duration*48000*8);
        seconds+=frameCount*secondsPerFrame*ratio+3;
      } else {
        bytes+=f==='png'?width*height*4:4*1024**2;
        seconds+=f==='png'?3*ratio+1:1;
      }
      return file;
    });
    return {id,lines,names,product:p.product.id,color:p.product.options.color,aspect:p.output.aspect};
  });
  bytes=Math.ceil(bytes+peak+32*1024**2);
  if (bytes>freeBytes) issues.push({lines:[...new Set(items.flatMap(i=>i.lines))],message:'저장 공간이 부족합니다. 대상 드라이브의 여유 공간을 확보하세요.'});
  return {id:plan.id,items,ads:items.length,files:Object.values(counts).reduce((a,b)=>a+b,0),counts,
    duplicates:plan.duplicates,bytes,freeBytes,seconds:Math.ceil(seconds),issues};
}
