import { readFile,writeFile,mkdir,copyFile,access } from 'node:fs/promises';
import { join } from 'node:path';
import { samples,projectFor } from './coverage.mjs';
import { prepareExport,hashFile } from '../../src/export/job.mjs';
import { runExport } from '../../src/export/run.mjs';

export const root='dist/qa';
export const qa='evidence/qa';
export const json=async file=>JSON.parse(await readFile(file,'utf8'));
export const save=(file,data)=>writeFile(file,JSON.stringify(data,null,2)+'\n');
export async function renderSample(s) {
  await mkdir(qa+'/projects',{recursive:true});
  await mkdir(root,{recursive:true});
  const project=projectFor(s),name=s.id+'-'+s.product;
  const movie=join(root,name+'.mp4'),record=join(root,s.id+'.json');
  const exists=await access(movie).then(()=>true,()=>false);
  if (exists) {
    const prior=await json(record);
    if (JSON.stringify(prior.project)!==JSON.stringify(project) || await hashFile(movie)!==prior.sha256) {
      throw Error(s.id+' 기존 파일과 설정이 다릅니다. 파일을 옮긴 후 다시 실행하세요.');
    }
    return prior;
  }
  await save(qa+'/projects/'+s.id+'.json',project);
  const job=await prepareExport(project,root+'/jobs',{name});
  const start=performance.now();
  console.log(s.id,'start',s.product,job.profile.width,job.profile.height,s.fps,job.profile.frameCount);
  const r=await runExport(job,e=>{
    if (e.phase==='capture' && e.frames && e.frames%300===0) console.log(s.id,e.frames,e.total);
  });
  if (r.status!=='complete') throw Error(s.id+' '+r.error);
  const elapsedMs=Math.round(performance.now()-start);
  const {sha256,bytes,path,verification}=r.files[0];
  const meta={project,elapsedMs,sha256,bytes,verification};
  await copyFile(join(job.root,path),movie,1);
  await save(record,meta);
  console.log(s.id,'ok',elapsedMs,'ms',bytes,'bytes');
  return meta;
}
if (import.meta.main) {
  const order=process.argv.slice(2);
  for (const id of order.length?order:samples.map(s=>s.id)) {
    try {await renderSample(samples.find(s=>s.id===id));}
    catch(e) {console.error(id,e.message);process.exitCode=1;}
  }
}
