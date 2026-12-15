import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { compileFilm } from '../../src/direction/compile.js';
import { sampleFilm } from '../../src/direction/sample.js';
import { encodeProject, decodeProject } from '../../src/project/codec.js';

const json=p=>JSON.parse(readFileSync(p,'utf8'));
const can=json('fixtures/projects/can.json');
const film=compileFilm(can);
const report=()=>json('evidence/editor/results.json');
const sha=data=>createHash('sha256').update(data).digest('hex');
function peak(samples) {
  let p=0;
  for (const n of samples) p=Math.max(p,Math.abs(n));
  return p;
}

test('S031 코드로 만드는 배경음 선택',async()=>{
  const { composeScore }=await import('../../src/audio/score.js');
  const score=(track,source=film)=>composeScore(source,{...can.audio,track},48000);
  const pcm=score('pulse');
  assert.equal(pcm.length,480000);
  assert.ok(pcm instanceof Float32Array && peak(pcm)>.02 && peak(pcm)<1);
  assert.equal(pcm[0],0);
  assert.equal(pcm.at(-1),0);
  assert.equal(sha(pcm),sha(score('pulse')));
  assert.notEqual(sha(pcm),sha(score('ambient')));
  assert.notEqual(sha(pcm),sha(score('pulse',compileFilm({...can,seed:37}))));
  assert.equal(peak(score('none')),0);
  assert.ok(pcm.some((v,i)=>i%2 && v!==pcm[i-1]));
});

test('S032 화면 동작과 효과음 연결',async()=>{
  const { mixFilmAudio }=await import('../../src/audio/mix.js');
  const { soundEvents }=await import('../../src/audio/events.js');
  const event={frame:90,type:'open',cutId:'action'};
  const one={...film,events:[event],cuts:[]};
  assert.equal(soundEvents(one,48000)[0].sample,72000);
  const fx={...can.audio,musicGain:0};
  const pcm=mixFilmAudio(one,fx,48000);
  assert.equal(peak(pcm.subarray(0,144000)),0);
  assert.ok(peak(pcm.subarray(144000,144100))>.001);
  assert.equal(peak(mixFilmAudio(film,{...fx,fxGain:0})),0);
  assert.equal(peak(mixFilmAudio(film,{...can.audio,muted:true})),0);
  const many=mixFilmAudio({...one,events:Array(24).fill(event)},{...can.audio,musicGain:1,fxGain:1});
  assert.ok(peak(many)<=1 && many.every(Number.isFinite));
  assert.equal(many.at(-1),0);
  const mac=compileFilm(json('fixtures/projects/mac-vertical.json'));
  assert.ok(soundEvents(mac,48000).some(e=>e.type==='boot'));
});

test('S033 재생·정지·탐색의 소리 동기화',async()=>{
  const { createTransport }=await import('../../src/player/transport.js');
  let now=2,active=0,max=0,offset;
  const source={now:()=>now,prepare:async()=>{},start(time){offset=time; max=Math.max(max,++active);},stop(){active--;}};
  const t=createTransport(film.profile,source);
  await t.play(0);
  for (const f of [86,177,12]) {
    now+=.5;
    await t.seek(f);
    assert.equal(offset,f/60);
    now+=.151;
    assert.ok(Math.abs(t.read()-(f+.151*60))<1);
  }
  t.pause();
  assert.equal(active,0);
  await t.play(299);
  now+=.2;
  assert.equal(t.read(),11);
  t.pause();
  const pending=t.play(126);
  t.pause();
  await pending;
  assert.equal(active,0);
  assert.equal(max,1);
  t.loop=false;
  await t.play(299);
  now+=1;
  assert.equal(t.read(),299);
  assert.equal(t.playing,false);
  assert.equal(active,0);
  // At 60 Hz the audio device can advance in chunks between display ticks.
  // Avoid alternating duplicate and skipped frames, then follow a real stall.
  await t.play(0);
  const start=now;
  for (let i=0;i<240;i++) {
    now=start+i/60+(i%2 ? -.004 : .004);
    assert.equal(t.read(i*1000/60),i);
  }
  now=start+4.2;
  assert.ok(Math.abs(t.read(4016)-252)<=1);
  now=start+4.32;
  assert.ok(Math.abs(t.read(4136)-4.32*60)<=1);
  t.pause();
});

test('S034 로컬 편집기 시작과 종료',async()=>{
  const { startEditor }=await import('../../tools/start.mjs');
  const a=await startEditor(), b=await startEditor({port:a.port});
  try {
    assert.notEqual(a.port,b.port);
    assert.match(a.url,/^http:\/\/127\.0\.0\.1:/);
    const page=await (await fetch(b.url)).text();
    assert.ok(page.includes('쇼핑 쇼츠') && !page.includes('/*STYLES*/'));
    for (const path of ['.git/config','README.md','../package.json','src/editor/main.js']) {
      assert.equal((await fetch(a.url+path)).status,404);
    }
    assert.equal((await fetch(a.url,{method:'POST'})).status,405);
  } finally { await b.close(); await a.close(); }
  await assert.rejects(fetch(a.url));
});

test('S035 제품·문구·스타일 편집 화면',async()=>{
  const { createEditorState }=await import('../../src/editor/state.js');
  const state=createEditorState(can);
  const bad=structuredClone(can);
  bad.product.options.widthMm=0;
  assert.ok(state.apply(bad).some(i=>i.path==='product.options.widthMm'));
  assert.deepEqual(state.current,can);
  for (const name of ['첫','두 번째','최종 제품']) {
    const next=state.current;
    next.brand.productName=name;
    assert.deepEqual(state.apply(next,'productName'),[]);
  }
  assert.equal(state.current.brand.productName,'최종 제품');
  state.undo();
  assert.equal(state.current.brand.productName,can.brand.productName);
});

test('S036 미리보기 부하와 안전 여백 표시',async()=>{
  const { previewSize }=await import('../../src/editor/preview.js');
  const { guideRect }=await import('../../src/editor/guides.js');
  const {profile}=film;
  const p=structuredClone(profile);
  assert.deepEqual(guideRect(p,960,640),{left:300,top:0,width:360,height:640});
  assert.ok(previewSize(960,640,'light',1).height<previewSize(960,640,'high',1).height);
  assert.deepEqual(p,profile);
  assert.ok(report().guidesOutsideCanvas);
});

test('S037 장면 막대와 오디오 조작',async()=>{
  const { stepFrame }=await import('../../src/editor/timeline.js');
  const { toggleMute }=await import('../../src/editor/audio-panel.js');
  assert.equal(stepFrame(299,1,film.profile),299);
  assert.equal(stepFrame(0,-1,film.profile),0);
  assert.equal(stepFrame(20,-1,film.profile),19);
  assert.deepEqual(toggleMute(toggleMute(can.audio)),can.audio);
  assert.ok(report().timeline);
});

test('S038 카메라 키프레임 직접 편집',async()=>{
  const { editCamera,retimeStyle }=await import('../../src/editor/camera-panel.js');
  const c=film.cuts[1],len=c.endFrame-c.startFrame;
  let next=can;
  for (const frame of [0,len-1,35]) next=editCamera(next,c.id,{frame,yaw:20,el:15,zoom:1.12,
    panX:.06,panY:-.03,easing:'linear',focusOffset:1.2});
  assert.deepEqual(decodeProject(encodeProject(next)),next);
  const changed=compileFilm(next);
  assert.equal(changed.cuts[1].keys.length,3);
  assert.deepEqual(changed.cuts[0],film.cuts[0]);
  assert.deepEqual(changed.cuts[2],film.cuts[2]);
  assert.notDeepEqual(sampleFilm(changed,c.startFrame+35).focus,sampleFilm(film,c.startFrame+35).focus);
  const retimed=compileFilm(retimeStyle(next,'luxury'));
  assert.equal(retimed.cuts[1].keys.length,3);
  assert.ok(retimed.cuts[1].keys.every(k=>k.yaw===20));
  assert.deepEqual(editCamera(next,c.id,{clear:true}),can);
  assert.ok(Array.isArray(editCamera(next,c.id,{frame:1,zoom:-1})));
  assert.ok(Array.isArray(editCamera(next,c.id,{frame:1,yaw:5,easing:'invalid'})));
  const tween=easing=>{
    const p=editCamera(can,c.id,{frame:0,yaw:0,panX:0,zoom:1,easing});
    const q=editCamera(p,c.id,{frame:40,yaw:40,panX:.2,zoom:1.8});
    return sampleFilm(compileFilm(q),c.startFrame+10);
  };
  assert.equal(tween('linear').yaw,10);
  assert.equal(tween('linear').zoom,1.2);
  assert.equal(tween('linear').panX,.05);
  assert.ok(tween('in').yaw<10 && tween('out').yaw>10);
  assert.deepEqual(can.direction.overrides,[]);
});

test('S039 실행 취소·저장·재열기',async()=>{
  const { createHistory }=await import('../../src/editor/history.js');
  const { openProject }=await import('../../src/editor/project-io.js');
  const h=createHistory(can);
  for (const name of ['봄','여름','가을']) {
    const p=h.current;
    p.brand.name=name;
    h.push(p);
  }
  h.undo();h.undo();
  assert.equal(h.current.brand.name,'봄');
  h.redo();
  assert.equal(h.current.brand.name,'여름');
  assert.deepEqual(openProject(encodeProject(h.current)),h.current);
  assert.ok(Array.isArray(openProject('{bad')));
  const x=h.current;
  x.audio.musicGain=.2;
  h.push(x);
  assert.equal(h.canRedo,false);
});

test('S040 편집 흐름 첫 사용자 검수',async()=>{
  const r=report();
  assert.deepEqual(r.reopenedFrames,[0,150,299]);
  assert.equal(r.maxActiveSources,1);
  assert.ok(r.seeks.length>=3 && r.seeks.every(s=>s.errorFrames<=1));
  assert.ok(r.hiddenPaused && r.invalidKept && r.history && r.webglMessage && r.cameraDrag);
  assert.equal(r.audioRate,48000);
  for (const asset of r.files) assert.equal(sha(readFileSync(asset.path)),asset.sha256);
  const p=decodeProject(readFileSync('fixtures/projects/editor-example.json','utf8'));
  assert.equal(p.output.aspect,'9:16');
  assert.equal(p.direction.overrides.length,3);
  assert.equal(p.audio.track,'ambient');
});
