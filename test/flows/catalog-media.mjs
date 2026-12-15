import {copyFile,mkdir,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {movieJobs} from './catalog-projects.mjs';
import {prepareExport,hashFile} from '../../src/export/job.mjs';
import {runExport} from '../../src/export/run.mjs';

export const out=resolve('dist/catalog');
export async function renderCatalog(names=[]) {
  await mkdir(out,{recursive:true});
  const jobs=movieJobs().filter(({file})=>!names.length||names.includes(file.slice(0,-4)));
  assert.equal(jobs.length,names.length||11);
  for (const {file,project} of jobs) {
    const start=performance.now();
    const job=await prepareExport(project,out,['mp4']);
    const result=await runExport(job);
    assert.equal(result.status,'complete',result.error);
    const [item]=result.files;
    const renderSeconds=Math.round((performance.now()-start)/10)/100;
    assert.ok(item.verification.ok && item.verification.frames===job.profile.frameCount);
    await copyFile(join(out,item.path),join(out,file));
    assert.equal(await hashFile(join(out,file)),item.sha256);
    await writeFile(join(out,file+'.json'),JSON.stringify({project,renderSeconds,sha256:item.sha256}));
    console.log('PASS',file,item.verification.frames,'frames',item.bytes,'bytes',renderSeconds,'s');
  }
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) await renderCatalog(process.argv.slice(2));
