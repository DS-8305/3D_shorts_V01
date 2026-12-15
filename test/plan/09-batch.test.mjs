import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mkdtemp,readFile,writeFile,stat,access,rename,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseBatch } from '../../src/batch/import.mjs';
import { expandBatch } from '../../src/batch/expand.mjs';
import { jobKey } from '../../src/batch/identity.mjs';
import { previewBatch } from '../../src/batch/preview.mjs';
import { runQueue,renderJob } from '../../src/batch/queue.mjs';
import { controlQueue } from '../../src/batch/controls.mjs';
import { checkpoint,readCheckpoint } from '../../src/batch/checkpoint.mjs';
import { restoreQueue } from '../../src/batch/recover.mjs';
import { savePreset,applyPreset } from '../../src/presets/library.js';
import { summarizeBatch,writeReport } from '../../src/batch/report.mjs';
import { compileFilm } from '../../src/direction/compile.js';
import { switchProduct } from '../../src/editor/options.js';
import { startEditor } from '../../tools/start.mjs';
import { createExportSession } from '../../tools/export-service.mjs';

const read=path=>readFileSync(path,'utf8');
const base=JSON.parse(read('fixtures/projects/can.json'));
const sample=read('fixtures/batch/sample.json');
const parse=(text=sample,p=base)=>parseBatch(text,'json',p);
const plan=(mode='rows',p=base)=>expandBatch(parse(sample,p).rows,mode);
const html=()=>plan('rows',{...base,output:{...base.output,formats:['html']}});
async function temp(t) {
  const dir=await mkdtemp(join(tmpdir(),'shorts-test-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  return dir;
}
const ok=()=>({status:'complete',files:[]});
const fail=()=>({status:'failed',error:'테스트 오류'});
const statuses=q=>q.jobs.map(j=>j.status);

test('S081 일괄 제작 목록 입력',()=>{
  const result=parseBatch(read('fixtures/batch/korean.csv'),'csv',base);
  assert.deepEqual(result.rows.map(r=>r.line),[2,5]);
  assert.deepEqual(result.issues.map(r=>r.line),[4]);
  assert.equal(result.rows[0].project.brand.tagline,'시원하게, "지금"');
  assert.equal(result.rows[1].project.output.aspect,base.output.aspect);
  const multi=parseBatch('product,tagline\ncan,"1\n2"\nbad,3\nwatch,4','csv',base);
  assert.equal(multi.rows[1].line,5);
  assert.equal(multi.issues[0].line,4);
  assert.equal(parse('[{"seed":0},{"product":"__proto__"},{"color":"red"}]').rows[0].project.seed,0);
  assert.equal(parse('[{},{"seed":"3.5"},{"invalid":"?"}]').issues.length,2);
  assert.ok(parseBatch('product,tagline\ncan,"hi','csv',base).issues.length);
  assert.equal(parse().rows.length,3);
});

test('S082 버전 조합과 중복 제거',()=>{
  const rows=parse().rows;
  const all=expandBatch([...rows,{...rows[0],line:9}],'all');
  assert.equal(all.jobs.length,12);
  assert.equal(new Set(all.jobs.map(j=>j.id)).size,12);
  assert.ok(all.jobs.some(j=>j.lines.includes(9)));
  assert.equal(expandBatch([...rows,rows[0]]).jobs.length,3);
  const p=structuredClone(base);
  p.product.options.drops='on';
  p.output.formats.reverse();
  p.product.options.color=p.product.options.color.toUpperCase();
  assert.equal(jobKey(base),jobKey(p));
  assert.notEqual(jobKey(p,'other'),jobKey(base));
  const variants=parse('[{},{"seed":0},{"tagline":"다른 문구"}]').rows;
  assert.equal(expandBatch(variants).jobs.length,3);
  assert.throws(()=>expandBatch(rows,'unknown'));
});

test('S083 시작 전 수량·용량·파일명 확인',()=>{
  const q=plan('all'),before=structuredClone(q);
  const info=previewBatch(q,{freeBytes:2**40});
  assert.equal(info.ads,12);
  assert.equal(info.files,36);
  assert.equal(new Set(info.items.flatMap(j=>j.names)).size,36);
  assert.ok(info.bytes>0 && info.seconds>0 && info.issues.length===0);
  assert.deepEqual(q,before);
  q.jobs[1].name=q.jobs[0].name;
  q.jobs[2].name='../x';
  const issues=previewBatch(q,{freeBytes:1,missing:{mp4:'FFmpeg 필요'}}).issues;
  for (const word of ['공간','경로','중복','FFmpeg']) assert.ok(issues.some(i=>i.lines.length && i.message.includes(word)));
});

test('S084 한 번에 한 작업씩 처리',async()=>{
  let active=0,max=0,index=0;
  const q=plan();
  await runQueue(q,async()=>{
    max=Math.max(max,++active);
    await new Promise(r=>setTimeout(r,3));
    active--;
    if (++index===2) throw Error('두 번째 실패');
    return ok();
  });
  assert.equal(max,1);
  assert.equal(q.state,'done');
  assert.deepEqual(statuses(q),['complete','failed','complete']);
  assert.match(q.jobs[1].history[0].error,/두 번째/);
});

test('S085 진행 기록 저장과 재시작 복구',async t=>{
  const dir=await temp(t),q=html();
  await runQueue(q,renderJob(dir),undefined,async state=>{
    await checkpoint(dir,state);
    if (state.jobs[1].status==='running') throw Error('전원 중단');
  }).then(()=>assert.fail('중단 누락'),e=>assert.match(e.message,/중단/));
  const disk=await readCheckpoint(dir);
  const after=await restoreQueue(disk,dir);
  assert.deepEqual(statuses(after),['complete','pending','pending']);
  const file=join(dir,after.jobs[0].files[0].path);
  const mtime=(await stat(file)).mtimeMs;
  await runQueue(after,renderJob(dir));
  assert.equal((await stat(file)).mtimeMs,mtime);
  const invalid=structuredClone(after);
  invalid.jobs[0].project.seed++;
  await assert.rejects(restoreQueue(invalid,dir));
  const changed=structuredClone(after);
  changed.jobs[1].files[0].verification.ok=false;
  changed.jobs[2].files[0].path='../x';
  assert.deepEqual(statuses(await restoreQueue(changed,dir)),['complete','pending','pending']);
  await writeFile(file,'손상');
  assert.deepEqual(statuses(await restoreQueue(after,dir)),['pending','complete','complete']);
});

test('S086 일시 정지·취소·선택 재시도',async()=>{
  const q=plan();
  await runQueue(q,()=>{controlQueue(q,'pause');return ok();});
  assert.equal(q.state,'paused');
  assert.deepEqual(statuses(q),['complete','pending','pending']);
  await runQueue(q,(job,signal)=>{
    if (job===q.jobs[1]) { controlQueue(q,'cancel');assert.ok(signal.aborted);return {status:'cancelled'}; }
    return fail();
  });
  assert.deepEqual(statuses(q),['complete','cancelled','failed']);
  controlQueue(q,'retry',[q.jobs[2].id]);
  await runQueue(q,ok);
  assert.deepEqual(q.jobs.map(j=>j.attempt),[1,1,2]);
  assert.deepEqual(statuses(q),['complete','cancelled','complete']);
  const full=plan();
  await runQueue(full,()=>{throw Object.assign(Error('disk'),{code:'ENOSPC'});});
  assert.equal(full.state,'held');
  assert.deepEqual(statuses(full),['failed','pending','pending']);
  assert.throws(()=>controlQueue(full,'retry',[full.jobs[1].id]));
  const ids=[full.jobs[0].id];
  controlQueue(full,'retry',ids);
  await runQueue(full,ok,undefined,undefined,ids);
  assert.equal(full.state,'paused');
  assert.deepEqual(statuses(full),['complete','pending','pending']);
});

test('S087 편집기에 대기열 화면 연결',async t=>{
  const root=join(await temp(t),'exports');
  const start=async()=>{
    const session=createExportSession({root,tools:{checks:{}}});
    const server=await startEditor({html:'<head>',session});
    t.after(server.close);
    async function post(action,data={},token=session.token) {
      const res=await fetch(server.url+'api/batch/'+action,{method:'POST',body:JSON.stringify(data),
        headers:{origin:new URL(server.url).origin,'Content-Type':'application/json','x-studio-token':token}});
      return [res.status,await res.json()];
    }
    return {session,server,post};
  };
  const {session,server,post}=await start();
  const input={base:{...base,output:{...base.output,formats:['html']}},format:'json',text:sample,mode:'rows'};
  assert.equal((await post('preview',input,'invalid'))[0],403);
  const [status,preview]=await post('preview',input);
  assert.equal(status,200);
  await assert.rejects(access(root));
  assert.equal((await post('start',{...input,id:'wrong'}))[0],400);
  const replies=await Promise.all([1,2].map(()=>post('start',{...input,id:preview.id})));
  assert.ok(replies.every(([code,result])=>code===200 && result.id===preview.id));
  await session.batch.done;
  const result=(await post('status'))[1];
  assert.deepEqual(result.jobs.map(j=>j.attempt),[1,1,1]);
  await server.close();
  const second=await start();
  assert.equal((await second.post('list'))[1][0].id,preview.id);
  assert.equal((await second.post('restore',{id:'../x'}))[0],400);
  const restored=(await second.post('restore',{id:preview.id}))[1];
  assert.deepEqual(statuses(restored),['complete','complete','complete']);
  assert.deepEqual(restored.jobs.map(j=>j.files),result.jobs.map(j=>j.files));
});

test('S088 브랜드와 제작 설정 재사용',()=>{
  const saved=savePreset(base,'brand'),watch=switchProduct(base,'watch');
  watch.brand.color='#000000';
  watch.direction.style='luxury';
  const other=applyPreset(watch,saved);
  assert.equal(other.product.id,'watch');
  assert.equal(other.direction.style,'luxury');
  assert.deepEqual(other.brand,base.brand);
  other.brand.name='수정';
  assert.deepEqual(applyPreset(base,saved).brand,base.brand);
  assert.equal(applyPreset(watch,savePreset(base,'direction')).direction.style,base.direction.style);
  assert.throws(()=>applyPreset(base,{...saved,version:2}),/버전/);
});

test('S089 결과 목록과 재현 기록',async t=>{
  const root=await temp(t),dir=join(root,'local');
  const {mkdir}=await import('node:fs/promises');
  await mkdir(dir);
  const q=html();
  await runQueue(q,(job,...args)=>job===q.jobs[0]?renderJob(dir)(job,...args):
    job===q.jobs[1]?{status:'cancelled'}:{status:'failed',error:'X:\\local\\private\\foo'});
  const report=summarizeBatch(q);
  assert.equal(report.counts.complete+report.counts.failed+report.counts.cancelled,3);
  assert.equal(report.jobs[0].seed,q.jobs[0].project.seed);
  assert.deepEqual(compileFilm(report.jobs[0].project).cuts,compileFilm(q.jobs[0].project).cuts);
  await writeReport(dir,q);
  assert.doesNotMatch(await readFile(join(dir,'results.json'),'utf8'),/private/);
  const moved=join(root,'moved');
  await rename(dir,moved);
  const path=report.jobs[0].files[0].path;
  assert.ok((await readFile(join(moved,'index.html'),'utf8')).includes(path));
  await access(join(moved,path));
});

test('S090 일괄 제작 중단 복구 실전 검수',async t=>{
  const { exerciseRecovery }=await import('../flows/batch.mjs');
  const result=await exerciseRecovery(await temp(t),false);
  assert.equal(result.total,12);
  assert.equal(result.reused,11);
  assert.equal(result.repaired,1);
  assert.equal(result.verified,12);
  assert.equal(result.files,12);
});
