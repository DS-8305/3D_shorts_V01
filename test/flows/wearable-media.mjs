import assert from 'node:assert/strict';
import {copyFile,mkdir,readFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {prepareExport,hashFile} from '../../src/export/job.mjs';
import {runExport} from '../../src/export/run.mjs';

export const out=resolve('dist/wearables');
export async function projects() {
  const load=async id=>JSON.parse(await readFile('fixtures/projects/'+id+'.json','utf8'));
  const list=[{file:'watch-20s-120.mp4',project:await load('watch-20s-120')}];
  for (const id of ['smartwatch','earbuds','watch']) for (const aspect of ['9:16','16:9']) {
    const project=await load(id);
    project.output.aspect=aspect;
    if (id==='earbuds' && aspect==='16:9') project.product.options.caseMode='return';
    if (id==='watch' && aspect==='16:9') project.product.options.movement='tick';
    if (id==='smartwatch' && aspect==='16:9') project.product.options.face='digits';
    list.push({file:id+'-'+aspect.replace(':','x')+'.mp4',project});
  }
  return list;
}
export async function renderWearables() {
  await mkdir(out,{recursive:true});
  for (const {project,file} of await projects()) {
    const job=await prepareExport(project,out,['mp4']);
    const result=await runExport(job,e=>{
      if (e.phase==='capture' && e.frames>0 && e.frames%300===0) console.log(file,e.frames,'/',e.total);
    });
    assert.equal(result.status,'complete',result.error);
    const [f]=result.files;
    assert.ok(f.verification.ok && f.verification.frames===job.profile.frameCount);
    await copyFile(join(out,f.path),join(out,file));
    assert.equal(await hashFile(join(out,file)),f.sha256);
    console.log('PASS',file,f.bytes,'bytes',f.verification.videoSeconds,'seconds');
  }
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) await renderWearables();
