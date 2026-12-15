import { hashFile } from '../../src/export/job.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync,existsSync } from 'node:fs';
import { buildCoverage,samples } from '../matrix/coverage.mjs';
import { catalog } from '../../src/products/catalog.js';
const read=file=>readFileSync(file,'utf8');
const qa=file=>JSON.parse(read('evidence/qa/'+file+'.json'));
const ids=Object.keys(catalog);
const proof=path=>assert.ok(existsSync(path),path);

test('S091 자동 검사 대상과 실제 출력 표본 확정',()=>{
  const c=buildCoverage();
  assert.equal(c.profiles,160);
  assert.equal(c.timelines,4800);
  assert.deepEqual(c.missing,[]);
  assert.ok(buildCoverage(samples.filter(s=>s.id!=='M7')).missing.includes('duration:30'));
  assert.deepEqual(c,qa('coverage'));
});

test('S092 프레임·색·음향 실제 파일 검사',async()=>{
  const media=qa('media');
  assert.equal(media.length,8);
  assert.deepEqual(media.map(m=>m.id),samples.map(s=>s.id));
  for (const [i,m] of media.entries()) {
    assert.equal(m.verified,true);
    assert.equal(m.frames,[900,150,240,2400,600,600,900,120][i]);
    assert.deepEqual(m.decoded,[0,Math.floor(m.frames/2),m.frames-1]);
    assert.ok(m.playback.ended && m.playback.presented>0);
    assert.ok(m.events.length && m.events.every(e=>e.correlation>.65 && Math.abs(e.lagSamples)<=48000/m.fps));
    assert.equal(m.sha256.length,64);
    assert.equal(await hashFile('evidence/qa/videos/'+m.id+'-'+m.product+'.mp4'),m.sha256);
    assert.equal(m.timestamps,m.frames);
    assert.deepEqual([m.color,m.primaries,m.transfer,m.sampleRate,m.channels],['bt709','bt709','bt709',48000,2]);
    proof('evidence/qa/'+m.id+'.jpg');
    proof('evidence/qa/projects/'+m.id+'.json');
  }
});

test('S093 렌더링 반복성과 역방향 검증',()=>{
  const runs=qa('repeatability');
  assert.deepEqual(runs.map(r=>r.id),ids);
  for (const r of runs) {
    assert.ok(r.stable && r.orders===4 && r.samples>=5);
    assert.ok(r.changedMae>r.limit && r.mae<=r.limit);
    assert.match(r.pcm,/^[0-9a-f]{64}$/);
  }
});

test('S094 제품별 광고 품질 최종 검토',()=>{
  const sheet=qa('visual-review');
  assert.equal(sheet.items.length,50);
  for (const id of ids) {
    const rows=sheet.items.filter(r=>r.id===id);
    assert.equal(new Set(rows.map(r=>r.criterion)).size,5);
    for (const r of rows) {
      assert.ok(Number.isInteger(r.frame) && r.frame>=0);
      if (!r.reviewer) assert.equal(r.verdict,'미확인');
    }
  }
  proof('evidence/qa/review.html');
});

test('S095 성능과 장시간 자원 안정성',()=>{
  const p=qa('performance');
  assert.equal(p.transitions.length,20);
  assert.ok(p.medianMs>0 && p.peakBytes>=p.afterBytes);
  assert.equal(p.remainingProcesses,0);
  assert.ok(p.stable);
  assert.ok(p.exports.some(r=>r.status==='cancelled') && p.exports.filter(r=>r.status==='complete').length>=2);
});

test('S096 오프라인과 예외 상황 검증',()=>{
  const r=qa('recovery');
  assert.deepEqual(Object.keys(r.cases).sort(),['disk','json','network','permission','tools','webgl']);
  assert.ok(Object.values(r.cases).every(c=>c.ok && c.hint.length));
  assert.ok(r.originalKept && r.completedKept && r.closed && !r.externalRequests);
});

test('S097 Windows 실행과 환경 안내',async()=>{
  const { diagnoseWindows }=await import('../../tools/doctor.mjs');
  const r=await diagnoseWindows({checks:{browser:true,webgl2:true}});
  assert.ok(!r.mp4 && r.png && r.html && r.hints.join().includes('FFmpeg'));
  assert.doesNotMatch(read('start-studio.bat'),/npm (ci|install)|runas/i);
  proof('docs/windows.md');
});

test('S098 초보자용 첫 광고 안내서',()=>{
  const r=qa('first-ad');
  assert.ok(r.saved && r.reopened && r.seconds>0);
  assert.ok(r.reviewer || r.status==='자체 점검');
  assert.equal(JSON.parse(read('examples/first-ad.json')).direction.duration,5);
  const guide=read('docs/first-ad.md');
  for (const step of ['상품 선택','내보내기 시작','설정 열기','일괄 제작']) assert.ok(guide.includes(step));
});

test('S099 로컬 전달본과 의존성 정리',async()=>{
  const bundle=qa('bundle');
  assert.ok(bundle.checked && bundle.files>0 && bundle.reopened && bundle.shutdown && bundle.frames===150);
  assert.match(bundle.sha256,/^[0-9a-f]{64}$/);
  const { allowed }=await import('../../tools/package-local.mjs');
  for (const path of ['.work/ffmpeg-path.txt','dist/file.mp4','src/../.env','node_modules/cache','exports/a.png','src/.env']) {
    assert.equal(allowed(path),false,path);
  }
  for (const path of ['package-lock.json','examples/first-ad.json','docs/licenses.md','docs/limitations.md','start-studio.bat']) {
    assert.ok(allowed(path),path);proof(path);
  }
});

test('S100 최종 시연과 종료 판정',()=>{
  const doc=read('docs/acceptance.md');
  for (let i=91;i<=100;i++) assert.ok(doc.includes('S'+String(i).padStart(3,'0')));
  for (const key of ['S004','S010','S020','S094','S098']) assert.ok(doc.includes(key));
  if (qa('visual-review').items.some(r=>r.verdict!=='통과') || !qa('first-ad').reviewer) {
    assert.ok(doc.includes('인수 보류'));
    assert.doesNotMatch(doc,/100\/100 완료/);
  }
  proof('docs/next-maintainer.md');
});
