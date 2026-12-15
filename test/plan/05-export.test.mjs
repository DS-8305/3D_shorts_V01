import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp,readFile,writeFile,unlink,rmdir,readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join,dirname } from 'node:path';

const digest=data=>createHash('sha256').update(data).digest('hex');
const read=async p=>JSON.parse(await readFile(p,'utf8'));
const can=await read('fixtures/projects/can.json');
const report=()=>read('evidence/export/results.json');
async function workspace(t) {
  const root=await mkdtemp(join(tmpdir(),'쇼츠 파일 검사 '));
  const jobs=[];
  t.after(async()=>{
    for (const job of jobs) {
      await job.close();
      for (const item of job.results) await unlink(join(root,item.path));
      await rmdir(job.directory);
    }
    await rmdir(root);
  });
  return {root,jobs};
}

test('S041 작업별 저장 공간과 파일 이름',async t=>{
  const {prepareExport}=await import('../../src/export/job.mjs');
  const {safeName}=await import('../../src/export/paths.mjs');
  const {root,jobs}=await workspace(t);
  const p=structuredClone(can);
  p.brand.productName='제주 유자 <세일> : "특가" *? |';
  const original=join(root,'보관 파일.html');
  const before=digest('original');
  await writeFile(original,'original',{flag:'wx'});
  try {
    jobs.push(...await Promise.all([prepareExport(p,root,['html']),prepareExport(p,root,['html'])]));
    const [a,b]=jobs;
    assert.notEqual(a.directory,b.directory);
    assert.notEqual(a.work,b.work);
    assert.equal(dirname(a.directory),a.root);
    assert.equal(dirname(a.work),a.directory);
    assert.match(a.name,/제주 유자/);
    assert.doesNotMatch(a.name,/[<>:"/\\|?*]/);
    assert.notEqual(safeName('CON.txt'),'CON.txt');
    p.brand.name='바뀜';
    assert.equal(a.project.brand.name,'LUMO');
    const saved=await a.save('html',Buffer.from('first'));
    const other=await b.save('html',Buffer.from('second'));
    assert.notEqual(saved.path,other.path);
    await assert.rejects(a.save('html',Buffer.from('third')),e=>e.code==='EEXIST');
    assert.equal(digest(await readFile(join(root,saved.path))),digest('first'));
    assert.equal(digest(await readFile(original)),before);
    for (const name of ['../escape','..\\bad','C:\\not-allowed','/root','..','x/../../bad']) {
      await assert.rejects(prepareExport(can,root,{name}));
    }
    await assert.rejects(prepareExport(can,root,['zip']));
    await assert.rejects(a.save('../escape',Buffer.alloc(0)));
    assert.equal(a.results.length,1);
  } finally { await unlink(original); }
});

test('S042 오프라인 단일 HTML 묶기',async t=>{
  const {buildPlayer}=await import('../../src/export/html.mjs');
  const {prepareExport}=await import('../../src/export/job.mjs');
  const {root,jobs}=await workspace(t);
  const p=structuredClone(can);
  p.brand.productName='직접 </script><b> 표시';
  const job=await prepareExport(p,root,['html']);
  jobs.push(job);
  const file=await buildPlayer(job);
  const html=await readFile(join(root,file.path),'utf8');
  assert.equal(digest(html),file.sha256);
  assert.ok(html.includes('MIT License') && !html.includes(p.brand.productName));
  assert.ok(!html.includes('MacBook Pro') && !html.includes('/*PLAYER*/'));
  const config=html.match(/<script type="application\/json" id="data">([^<]+)<\/script>/);
  assert.ok(config);
  assert.deepEqual(JSON.parse(config[1]).project,p);
  const {offline}=await report();
  assert.deepEqual(offline,{files:1,externalRequests:0,played:true,seek:true,stereo:true,literalTitle:true});
});

test('S043 정확한 프레임 단위 캡처',async()=>{
  const {pumpFrames}=await import('../../src/export/capture.mjs');
  const profile={width:1080,height:1920,frameCount:300,fps:60};
  const order=[];
  let busy=false;
  const get=async index=>{
    assert.equal(busy,false);
    return {index,width:1080,height:1920,bytes:Buffer.from([42])};
  };
  const stats=await pumpFrames(profile,get,async item=>{
    busy=true;
    if (item.index%10===0) await new Promise(r=>setTimeout(r,1));
    order.push(item.index);
    busy=false;
  });
  assert.equal(stats.count,300);
  assert.deepEqual(order,Array.from({length:300},(_,i)=>i));
  await assert.rejects(pumpFrames(profile,()=>get(1),()=>{}));
  const signal=AbortSignal.abort();
  await assert.rejects(pumpFrames(profile,get,()=>{},signal),{name:'AbortError'});
  const {capture}=await report();
  assert.equal(capture.frameOrderHash,digest(JSON.stringify(order)));
  assert.equal(capture.repeatedFrameEqual,true);
  assert.equal(capture.inFlight,1);
});

test('S044 MP4 인코딩과 스테레오 합치기',async t=>{
  const {encodeMovie}=await import('../../src/export/encode.mjs');
  const {writePcm}=await import('../../src/export/pcm.mjs');
  const {prepareExport}=await import('../../src/export/job.mjs');
  const {root,jobs}=await workspace(t);
  const job=await prepareExport(can,root,['mp4']);
  jobs.push(job);
  const pcm=await writePcm(job);
  assert.equal(dirname(pcm.path),job.work);
  assert.equal((await readFile(pcm.path)).length,48000*5*2*4);
  await assert.rejects(encodeMovie(job,async()=>{},pcm,undefined,{ffmpeg:process.execPath}),e=>
    Number.isInteger(e.exitCode) && e.exitCode!==0 && Boolean(e.stderr));
  assert.deepEqual(job.results,[]);
  assert.ok(!(await readdir(job.directory)).some(f=>f.endsWith('.mp4')));
  const {movies}=await report();
  assert.deepEqual(movies.map(m=>[m.width,m.height]),[[1080,1920],[1080,1350]]);
  for (const m of movies) {
    assert.deepEqual([m.video,m.pixelFormat,m.color,m.audio,m.sampleRate,m.channels],
      ['h264','yuv420p','bt709','aac',48000,2]);
    assert.equal(m.frames,300);
    assert.ok(Math.abs(m.videoSeconds-5)<1/60 && Math.abs(m.audioSeconds-5)<1/60);
    assert.ok(Math.abs(m.videoSeconds-m.audioSeconds)<1/60);
  }
});

test('S045 포스터 프레임 저장',async()=>{
  const {choosePoster}=await import('../../src/export/poster.mjs');
  const {compileFilm}=await import('../../src/direction/compile.js');
  const film=compileFilm(can);
  const pick=choice=>choosePoster(film,choice);
  assert.equal(pick().frame,film.heroFrame);
  assert.equal(pick().guides,false);
  assert.equal(pick(0).frame,0);
  assert.equal(pick({frame:299,title:'off'}).title,'off');
  for (const index of [-1,300,1.3,NaN]) assert.throws(()=>pick(index));
  assert.throws(()=>pick({frame:0,guides:'yes'}));
  const {posters,files}=await report();
  assert.deepEqual(posters.frames,[film.heroFrame,0,299]);
  assert.ok(posters.titleSwitch && posters.guideSwitch && posters.repeatedFrameEqual);
  for (const f of files) {
    const blob=await readFile(f.path);
    assert.equal(digest(blob),f.sha256,f.path);
    if (f.path.endsWith('.png')) {
      assert.equal(blob.toString('ascii',1,4),'PNG');
      assert.deepEqual([blob.readUInt32BE(16),blob.readUInt32BE(20)],[f.width,f.height]);
    }
  }
});

test('S046 미디어 실제 규격과 시각 검사',async t=>{
  const {validateStreams,verifyArtifact}=await import('../../src/export/verify.mjs');
  const {root}=await workspace(t);
  const profile={width:1080,height:1920,frameCount:300,fps:60,duration:5};
  const streams=[
    {codec_type:'video',codec_name:'h264',width:1080,height:1920,pix_fmt:'yuv420p',color_space:'bt709',
      color_transfer:'bt709',color_primaries:'bt709',duration:'5',nb_frames:'300',time_base:'1/15360',avg_frame_rate:'60/1'},
    {codec_type:'audio',codec_name:'aac',channels:2,sample_rate:'48000',duration:'5'},
  ];
  const frames=Array.from({length:300},(_,i)=>({media_type:'video',pts:i*256}));
  assert.deepEqual(validateStreams({streams,frames},profile).issues,[]);
  for (const entry of await read('test/fixtures/media-cases.json')) {
    const data=structuredClone({streams,frames});
    if (entry.case==='missing-frame') data.frames.splice(60,1);
    if (entry.case==='duplicate-time') data.frames[11].pts=data.frames[10].pts;
    if (entry.case==='wrong-sample-rate') data.streams[1].sample_rate=44100;
    if (entry.case==='wrong-color') data.streams[0].color_primaries='unknown';
    assert.ok(validateStreams(data,profile).issues.some(i=>i.code===entry.code));
  }
  const path=join(root,'깨진 포스터.png');
  await writeFile(path,Buffer.from('89504e470d0a1a0a','hex'));
  try { assert.equal((await verifyArtifact(path,profile,'png')).ok,false); }
  finally { await unlink(path); }
  for (const m of (await report()).movies) {
    assert.equal(m.timestamps,300);
    assert.equal(m.primaries,'bt709');
    assert.equal(m.transfer,'bt709');
  }
});

test('S047 진행률·취소·완료 처리',async t=>{
  const {prepareExport}=await import('../../src/export/job.mjs');
  const {runExport}=await import('../../src/export/run.mjs');
  const {root,jobs}=await workspace(t);
  const job=await prepareExport(can,root,['html']);
  jobs.push(job);
  const events=[];
  const result=await runExport(job,e=>events.push(e.phase));
  assert.equal(result.status,'complete');
  assert.ok(events.includes('verify') && events.at(-1)==='complete');
  for (const mode of ['cancel','disk','encoder']) {
    const next=await prepareExport(can,root,['html','mp4']);
    jobs.push(next);
    const controller=new AbortController();
    const failed=await runExport(next,()=>{},controller.signal,{
      source:async()=>{
        if (mode==='cancel') controller.abort();
        if (mode==='disk') throw Object.assign(new Error('공간 부족'),{code:'ENOSPC'});
      },
      ffmpeg:process.execPath,
    });
    assert.equal(failed.status,mode==='cancel' ? 'cancelled':'failed');
    if (mode==='disk') assert.match(failed.error,/공간/);
    assert.deepEqual(await readdir(next.directory),[]);
    assert.equal(digest(await readFile(join(root,result.files[0].path))),result.files[0].sha256);
  }
});

test('S048 편집기에 내보내기 연결',async t=>{
  const {createExportSession,submitExport}=await import('../../tools/export-service.mjs');
  const {root}=await workspace(t);
  const tools={checks:{browser:true,webgl2:true,ffmpeg:false,ffprobe:false}};
  const session=createExportSession({root,tools});
  const p=structuredClone(can);
  const first=submitExport(session,p,{formats:['html']});
  const second=submitExport(session,p,{formats:['html']});
  assert.equal(first.id,second.id);
  p.brand.name='나중에 수정';
  const result=await first.done;
  assert.equal(result.status,'complete');
  const path=join(root,result.files[0].path);
  assert.ok(!(await readFile(path,'utf8')).includes('나중에 수정'));
  await unlink(path); await rmdir(dirname(path));
  const missing=await submitExport(session,p,{formats:['mp4']}).done;
  assert.equal(missing.status,'failed');
  assert.match(missing.error,/FFmpeg/);
  await assert.rejects(async()=>submitExport(session,p,{formats:['html'],folder:'../bad'}));
  await session.close();
});

test('S049 고해상도 성능 사전 측정',async()=>{
  const {estimateExport}=await import('../../src/editor/estimate.js');
  const profile={width:1080,height:1920,frameCount:300,fps:60};
  assert.equal(estimateExport(profile,[],{mp4:true}).measured,false);
  const rates=await read('evidence/export/performance.json');
  assert.deepEqual(rates.runs.map(x=>x.profile.fps),[60,120]);
  for (const run of rates.runs) {
    const e=estimateExport(run.profile,run.samples,{mp4:true});
    assert.ok(e.measured && e.minSeconds>0 && e.maxSeconds>=e.minSeconds && e.freeBytes>0);
    assert.equal(estimateExport(run.profile,run.samples,{mp4:false}).measured,false);
    assert.equal(run.samples.length,2);
  }
});

test('S050 맥북 첫 광고 종단 검수',async()=>{
  const flow=await read('evidence/export/delivery.json');
  assert.ok(flow.cancelled && flow.singleSubmit && flow.snapshot && flow.previousKept);
  assert.deepEqual(flow.ads.map(a=>[a.width,a.height]),[[1080,1920],[1920,1080]]);
  for (const ad of flow.ads) {
    assert.equal(ad.frames,300);
    assert.ok(ad.played && ad.isolated && ad.posterMatches && ad.audioLagFrames<=1);
    assert.ok(ad.comparisons.length>=3 && ad.comparisons.every(c=>c.meanError<6));
    for (const f of ad.files) assert.equal(digest(await readFile(f.path)),f.sha256);
  }
});
