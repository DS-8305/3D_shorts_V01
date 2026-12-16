import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createExportSession, submitExport } from '../../tools/export-service.mjs';
import { expandBatch } from '../../src/batch/expand.mjs';
import { previewBatch } from '../../src/batch/preview.mjs';
import { checkpoint, readCheckpoint } from '../../src/batch/checkpoint.mjs';
import { renderJob, runQueue } from '../../src/batch/queue.mjs';
import { restoreQueue } from '../../src/batch/recover.mjs';
import { prepareExport } from '../../src/export/job.mjs';

const can=JSON.parse(await readFile('fixtures/projects/can.json','utf8'));
can.output.formats=['html'];
const temp=()=>mkdtemp(join(tmpdir(),'shorts-check-'));

test('일괄 사전 확인과 직접 출력이 표시 불가능한 문구를 거부한다',async()=>{
  const dir=await temp();
  for (const tagline of ['첫 줄\n두 줄\n세 줄\n네 줄','매일'.repeat(150)]) {
    const p=structuredClone(can);
    p.brand.tagline=tagline;
    const {issues}=previewBatch(expandBatch([{project:p,line:9}]));
    assert.deepEqual(issues[0]?.lines,[9]);
    assert.match(issues[0].message,/문구/);
    await assert.rejects(prepareExport(p,dir),/문구/);
  }
  assert.deepEqual(await readdir(dir),[]);
});

test('중복 클릭은 하나로 묶고 서로 다른 내보내기와 측정은 구분한다',async t=>{
  const session=createExportSession({root:await temp(),tools:{checks:{}}});
  t.after(()=>session.close());
  const watch=JSON.parse(await readFile('fixtures/projects/watch.json','utf8'));
  const a=submitExport(session,can,{name:'A'});
  assert.equal(submitExport(session,structuredClone(can),{name:'A'}),a);
  assert.throws(()=>submitExport(session,watch,{name:'B'}),/진행 중/);
  assert.throws(()=>submitExport(session,can,{name:'B'}),/진행 중/);
  assert.throws(()=>submitExport(session,can,{name:'A'},true),/진행 중/);
  assert.equal((await a.done).status,'complete');
  const second=submitExport(session,watch,{name:'B',formats:['html']});
  assert.notEqual(second.id,a.id);
  assert.match((await second.done).files[0].path,/B\.html$/);
});

test('파일 확정 직후 진행 기록 오류가 나도 한 건만 복구한다',async()=>{
  const dir=await temp();
  const q=expandBatch([{project:can,line:1}]);
  await assert.rejects(runQueue(q,renderJob(dir),undefined,async state=>{
    if (state.jobs[0].status==='complete') throw Object.assign(Error('디스크 부족'),{code:'ENOSPC'});
    await checkpoint(dir,state);
  }),/디스크 부족/);
  const stale=await readCheckpoint(dir);
  assert.equal(stale.jobs[0].status,'running');
  const restored=await restoreQueue(stale,dir);
  await runQueue(restored,renderJob(dir),undefined,state=>checkpoint(dir,state));
  assert.equal(restored.jobs[0].status,'complete');
  assert.equal(restored.jobs[0].attempt,1);
  assert.equal(restored.jobs[0].files.length,1);
  const receipt=stale.jobs[0].publishing[0];
  const changed=structuredClone(stale);
  changed.jobs[0].publishing[0].sha256='bad';
  assert.equal((await restoreQueue(changed,dir)).jobs[0].status,'pending');
  const early=structuredClone(stale);
  early.jobs[0].publishing[0].path=receipt.path.replace(/-[\w-]{6}\//,'-absent/');
  assert.equal((await restoreQueue(early,dir)).jobs[0].status,'pending');
  assert.equal((await readdir(dir,{recursive:true})).filter(f=>f.endsWith('.html')).length,1);
});
