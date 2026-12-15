import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { copyFile,mkdir,mkdtemp,readFile,readdir,rename,stat,writeFile } from 'node:fs/promises';
import { join,resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileFilm } from '../../src/direction/compile.js';
import { prepareExport,hashFile } from '../../src/export/job.mjs';
import { verifyArtifact } from '../../src/export/verify.mjs';
import { resolveProfile } from '../../src/project/profile.js';
import { parseBatch } from '../../src/batch/import.mjs';
import { expandBatch } from '../../src/batch/expand.mjs';
import { checkpoint,readCheckpoint } from '../../src/batch/checkpoint.mjs';
import { restoreQueue } from '../../src/batch/recover.mjs';
import { renderJob,runQueue } from '../../src/batch/queue.mjs';
import { controlQueue } from '../../src/batch/controls.mjs';
import { writeReport } from '../../src/batch/report.mjs';

const read=path=>readFile(path,'utf8');
const status=q=>q.jobs.map(j=>j.status);
const allFiles=q=>q.jobs.flatMap(j=>j.files);
async function mock(dir,job) {
  const temp=await prepareExport(job.project,dir,{name:job.name});
  try {
    const file=await temp.save('html',Buffer.from('simulation '+job.id),{verification:{ok:true}});
    return {status:'complete',files:[file]};
  } finally {await temp.close();}
}
const worker=(dir,real)=>real?renderJob(dir):job=>mock(dir,job);

async function interrupted(dir,real) {
  const q=await readCheckpoint(dir);
  await runQueue(q,worker(dir,real),undefined,async state=>{
    await checkpoint(dir,state);
    if (state.jobs[1].status==='running') {
      // Wait at the second job boundary, before another browser or encoder is spawned.
      process.send('second');
      await new Promise(()=>{setInterval(()=>{},1000);});
    }
  });
}

async function fingerprint(dir,items) {
  return Promise.all(items.map(async f=>{
    const path=join(dir,f.path);
    return {sha256:await hashFile(path),mtime:(await stat(path,{bigint:true})).mtimeNs.toString()};
  }));
}

export async function exerciseRecovery(root,real=false,publish=false) {
  const base=JSON.parse(await read('fixtures/projects/can.json'));
  Object.assign(base.brand,{name:'MORU',wordmark:'MORU',color:'#ffe6a8'});
  base.output.fps=30;
  base.output.formats=real?['png','mp4']:['html'];
  const input=await read('fixtures/batch/sample.json');
  const initial=expandBatch(parseBatch(input,'json',base).rows,real?'rows':'all');
  const total=initial.jobs.length;
  assert.equal(total,real?3:12);
  const dir=await mkdtemp(join(root,'batch-'));
  const persist=q=>checkpoint(dir,q);
  const recover=async()=>restoreQueue(await readCheckpoint(dir),dir);
  const work=worker(dir,real);
  await persist(initial);
  const child=fork(fileURLToPath(import.meta.url),['--interrupt',dir,real?'render':'mock'],{windowsHide:true});
  const exited=once(child,'exit');
  const outcome=await Promise.race([once(child,'message'),exited]);
  if (outcome[0]==='second') child.kill();
  await exited;
  assert.equal(outcome[0],'second');
  const interruptedState=status(await readCheckpoint(dir));
  assert.deepEqual(interruptedState.slice(0,3),['complete','running','pending']);
  const q=await recover();
  assert.deepEqual(status(q),['complete',...Array(total-1).fill('pending')]);
  const first=await fingerprint(dir,q.jobs[0].files);
  await runQueue(q,(j,...args)=>j===q.jobs[1]?{status:'failed',error:'검사에서 지정한 일회성 실패'}:work(j,...args),undefined,persist);
  const failedState=status(q);
  assert.equal(failedState.filter(s=>s==='complete').length,total-1);
  assert.equal(failedState[1],'failed');
  controlQueue(q,'retry',[q.jobs[1].id]);
  await runQueue(q,work,undefined,persist);
  assert.deepEqual(await fingerprint(dir,q.jobs[0].files),first);
  assert.ok(status(q).every(s=>s==='complete'));
  const unchanged=await fingerprint(dir,allFiles(q));
  await runQueue(await recover(),()=>assert.fail('중복 실행'),undefined,persist);
  assert.deepEqual(await fingerprint(dir,allFiles(await recover())),unchanged);
  // The original stays outside the results folder. A new attempt must only
  // render the missing format, even when its sibling belongs to the same ad.
  const last=q.jobs.at(-1),lost=last.files.find(f=>f.format===(real?'png':'html'));
  await rename(join(dir,lost.path),join(root,'held-'+initial.id+'-'+dir.split(/[\\/]/).at(-1)+'.'+lost.format));
  const keep=allFiles(q).filter(f=>f!==lost);
  const before=await fingerprint(dir,keep);
  const repair=await recover();
  const reused=status(repair).filter(s=>s==='complete').length;
  assert.equal(reused,total-1);
  let repaired=0;
  await runQueue(repair,(j,...args)=>{
    repaired++;
    assert.equal(j.id,last.id);
    return work(j,...args);
  },undefined,persist);
  const final=await recover();
  const kept=allFiles(final).filter(f=>keep.some(k=>k.path===f.path));
  assert.deepEqual(await fingerprint(dir,kept),before);
  const report=await writeReport(dir,final);
  const moved=dir+'-moved';
  await rename(dir,moved);
  const disk=JSON.parse(await read(join(moved,'results.json')));
  assert.deepEqual(report,disk);
  const verified=report.counts.complete;
  assert.equal(verified,total);
  const files=(await readdir(moved,{recursive:true})).filter(f=>/\.(png|mp4|html)$/.test(f) && f!=='index.html').length;
  assert.equal(files,total*(real?2:1));
  assert.equal(new Set(allFiles(final).map(f=>f.path)).size,files);
  const gallery=await read(join(moved,'index.html'));
  const artifacts=[];
  for (const [i,job] of disk.jobs.entries()) {
    assert.deepEqual(compileFilm(job.project).cuts,compileFilm(initial.jobs[i].project).cuts);
    const profile=resolveProfile(job.project.output,job.project.direction.duration);
    for (const f of job.files) {
      const path=join(moved,f.path);
      assert.ok(gallery.includes(f.path));
      assert.equal(await hashFile(path),f.sha256);
      if (real) {
        const result=await verifyArtifact(path,profile,f.format);
        assert.ok(result.ok,JSON.stringify(result));
        const file=['sunset','watch','blue'][i]+'.'+f.format;
        artifacts.push({id:job.id,lines:job.lines,seed:job.project.seed,file,profile,sha256:f.sha256,bytes:f.bytes});
        if (publish) await copyFile(path,join('evidence/batch',file));
      }
    }
  }
  return {version:final.version,total,verified,files,interruptedState,failedState,reused,repaired,
    attempts:final.jobs.map(j=>j.attempt),unchangedFiles:kept.length,firstUnchanged:true,repeatedWithoutWork:true,
    movedAndChecked:true,artifacts};
}

if (import.meta.main) {
  if (process.argv[2]==='--interrupt') await interrupted(process.argv[3],process.argv[4]==='render');
  else {
    await mkdir('dist',{recursive:true});
    const root=resolve(await mkdtemp('dist/recovery-'));
    const publish=process.argv.includes('--publish');
    if (publish) await mkdir('evidence/batch',{recursive:true});
    const runs=[];
    for (const real of [false,true]) {
      const report=await exerciseRecovery(root,real,publish);
      runs.push(report);
      console.log(real?'real':'mock',report.total,report.verified,report.files,report.attempts);
    }
    await writeFile(join(publish?'evidence/batch':root,'recovery.json'),JSON.stringify(runs,null,2)+'\n');
    console.log(root);
  }
}
