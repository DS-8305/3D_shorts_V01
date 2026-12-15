import { readFile,mkdir,mkdtemp,writeFile,rmdir,stat } from 'node:fs/promises';
import { join,resolve } from 'node:path';
import { inspectTools } from './preflight.mjs';
import { prepareExport } from '../src/export/job.mjs';
import { withCapture } from '../src/export/capture.mjs';
import { encodeMovie } from '../src/export/encode.mjs';
import { estimateExport } from '../src/editor/estimate.js';
import { compileFilm } from '../src/direction/compile.js';
import { resolveProfile } from '../src/project/profile.js';

export async function benchmark(project,root,tools,signal) {
  const profile=resolveProfile(project.output,project.direction.duration);
  const samples=[];
  if (!tools.mp4 || project.direction.duration==='v2') return {profile,samples,estimate:{measured:false}};
  const job=await prepareExport(project,root,{name:'sample',formats:['mp4']});
  try {
    const {cuts,heroFrame}=compileFilm(project);
    const action=cuts.find(c=>c.id==='action');
    const middle=Math.floor((action.startFrame+action.endFrame)/2);
    const frames=12;
    await withCapture(job,async get=>{
      for (const [cut,start] of [['hero',heroFrame],['action',middle]]) {
        await get(start);
        const sampleProfile={...profile,frameCount:frames,duration:frames/profile.fps};
        const path=await job.scratch('f32');
        const count=Math.round(48000*sampleProfile.duration);
        await writeFile(path,Buffer.alloc(count*8),{flag:'wx'});
        const pcm={path,rate:48000,channels:2,samples:count};
        const sample={...job,profile:sampleProfile,save:async(_,file)=>(await stat(file)).size};
        const began=performance.now();
        const bytes=await encodeMovie(sample,async(_,sink)=>{
          for (let i=0;i<frames;i++) await sink({...await get(start+i-Math.floor(frames/2)),index:i});
        },pcm,signal);
        const elapsedMs=Math.round(performance.now()-began);
        samples.push({cut,start:start-Math.floor(frames/2),width:profile.width,height:profile.height,
          fps:profile.fps,frames,elapsedMs,bytes,rate:Number((frames*1000/elapsedMs).toFixed(2))});
      }
    },signal);
    return {profile,samples,estimate:estimateExport(profile,samples,tools)};
  } finally {
    await job.close();
    await rmdir(job.directory);
  }
}

if (import.meta.main) {
  const tools=await inspectTools();
  const project=JSON.parse(await readFile('fixtures/projects/mac-vertical.json','utf8'));
  const folder=resolve('dist','내보내기 검사');
  await mkdir(folder,{recursive:true});
  const root=await mkdtemp(join(folder,'속도 '));
  console.log(root);
  const report={product:project.product.id,platform:tools.platform,browser:tools.browser,
    node:tools.node,ffmpeg:tools.ffmpeg,runs:[]};
  for (const [size,fps] of [['fhd',60],['4k',120]]) {
    Object.assign(project.output,{size,fps});
    const run=await benchmark(project,root,tools);
    report.runs.push(run);
    console.log(size,fps,run.samples.map(s=>s.rate),run.estimate);
  }
  await writeFile(join(root,'performance.json'),JSON.stringify(report,null,2)+'\n');
}
