import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { compileFilm } from '../../src/direction/compile.js';
import { composeStems,mixFilmAudio } from '../../src/audio/mix.js';
import { soundEvents } from '../../src/audio/events.js';
import { ffmpegPath } from '../../src/export/media-tools.mjs';
import { verifyArtifact } from '../../src/export/verify.mjs';
import { hashFile } from '../../src/export/job.mjs';
import { samples,projectFor } from './coverage.mjs';
import { qa,root,save,json,renderSample } from './render.mjs';

const ff=(...args)=>execFileSync(ffmpegPath(),['-v','error','-xerror','-nostdin',...args,'pipe:1'],
  {windowsHide:true,maxBuffer:32*1024**2});
const round=n=>Number(n.toFixed(4));

// FFmpeg applies the MP4 edit list and AAC skip_samples during decoding.
// Compare the decoded PCM with the authored waveform, including effects
// near scene cuts. Search +/- two video frames in single audio samples.
export function eventOffsets(path,film,audio) {
  const raw=ff('-i',path,'-map','0:a:0','-ar','48000','-ac','2','-f','f32le');
  const pcm=new Float32Array(raw.buffer,raw.byteOffset,raw.length/4);
  const stems=composeStems(film,audio.track);
  const reference=mixFilmAudio(film,audio,48000,stems);
  assert.ok(pcm.length>=reference.length);
  const effect=Float32Array.from(pcm.subarray(0,reference.length),(v,i)=>v-stems.music[i]*audio.musicGain);
  const step=48000/film.profile.fps;
  return soundEvents(film).filter(e=>e.frame>0).map(({frame,type,sample})=>{
    const start=Math.max(step*2,sample);
    const end=Math.min(reference.length/2-step*2,sample+9600);
    assert.ok(start<end);
    const at=i=>2*i;
    let energy=0;
    for (let i=start;i<end;i+=8) energy+=stems.effects[at(i)]**2;
    const isolated=energy>.003;
    const x=isolated?stems.effects:reference,y=isolated?effect:pcm;
    let best=-1,lagSamples=0;
    for (let lag=-step*2;lag<=step*2;lag++) {
      let dot=0,xx=0,yy=0;
      for (let i=start;i<end;i+=8) {
        const a=x[at(i)],b=y[at(i+lag)];
        dot+=a*b;xx+=a*a;yy+=b*b;
      }
      const c=dot/Math.sqrt(xx*yy);
      if (c>best) {best=c;lagSamples=lag;}
    }
    return {type,frame,sample,signal:isolated?'effects':'mix',correlation:round(best),lagSamples};
  });
}

async function play(browser,path,duration) {
  const page=await browser.newPage({offline:true,viewport:{width:960,height:600}});
  try {
    await page.goto(pathToFileURL(path).href,{waitUntil:'domcontentloaded'});
    return await page.evaluate(async duration=>{
      const v=document.querySelector('video');
      if (!v) throw Error('로컬 MP4 재생기를 열 수 없습니다.');
      v.pause();v.muted=true;v.currentTime=0;v.playbackRate=1;
      const start=performance.now(),initial=v.getVideoPlaybackQuality();
      let presented=0;
      function frame() {presented++;if (!v.ended) v.requestVideoFrameCallback(frame);}
      v.requestVideoFrameCallback(frame);
      await new Promise((resolve,reject)=>{
        v.onended=resolve;
        v.onerror=()=>reject(Error(v.error?.message||'재생 실패'));
        setTimeout(()=>reject(Error('재생 시간 초과')),duration*2200+10000);
        v.play().catch(reject);
      });
      const quality=v.getVideoPlaybackQuality();
      return {ended:v.ended,seconds:v.currentTime,wallMs:Math.round(performance.now()-start),
        presented,total:quality.totalVideoFrames-initial.totalVideoFrames,
        dropped:quality.droppedVideoFrames-initial.droppedVideoFrames};
    },duration);
  } finally {await page.close();}
}

export async function inspectSample(s,browser) {
  const path=join(root,s.id+'-'+s.product+'.mp4');
  const {project,elapsedMs,sha256,bytes}=await json(join(root,s.id+'.json'));
  assert.deepEqual(project,projectFor(s));
  assert.equal(await hashFile(path),sha256);
  const film=compileFilm(project);
  const probe=await verifyArtifact(path,film.profile,'mp4');
  assert.ok(probe.ok,JSON.stringify(probe.issues));
  const decoded=[0,Math.floor(probe.frames/2),probe.frames-1];
  const select="select='"+decoded.map(i=>'eq(n,'+i+')').join('+')+"'";
  const pictures=ff('-i',path,'-vf',select+',scale=360:-2:flags=area,tile=3x1','-frames:v','1','-q:v','2','-f','image2','-vcodec','mjpeg');
  assert.ok(pictures.length>3000);
  await writeFile(qa+'/'+s.id+'.jpg',pictures);
  const events=eventOffsets(path,film,project.audio);
  for (const e of events) assert.ok(e.correlation>.65 && Math.abs(e.lagSamples)<=48000/probe.fps,JSON.stringify(e));
  const playback=await play(browser,path,s.duration);
  assert.ok(playback.ended && playback.presented>0 && Math.abs(playback.seconds-s.duration)<.05);
  const record={id:s.id,product:s.product,verified:true,sha256,bytes,elapsedMs,...probe,decoded,events,
    browser:browser.version(),playback};
  await save(join(root,s.id+'-checked.json'),record);
  console.log(s.id,record.frames,'frames',events.length,'cues',Math.max(...events.map(e=>Math.abs(e.lagSamples))),'samples',playback);
  return record;
}

export async function runMediaMatrix(plan=samples,{render=true}={}) {
  if (render) for (const s of plan) await renderSample(s);
  const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true});
  try {
    const results=[];
    for (const s of plan) results.push(await inspectSample(s,browser));
    if (plan.length===samples.length) await save(qa+'/media.json',results);
    return results;
  } finally {await browser.close();}
}

async function verifyPublished() {
  const records=await json(qa+'/media.json');
  assert.equal(records.length,samples.length);
  for (const [i,s] of samples.entries()) {
    const r=records[i],project=projectFor(s);
    const file=qa+'/videos/'+s.id+'-'+s.product+'.mp4';
    assert.equal(s.id,r.id);
    assert.deepEqual(await json(qa+'/projects/'+s.id+'.json'),project);
    assert.equal(await hashFile(file),r.sha256);
    const film=compileFilm(project);
    const probe=await verifyArtifact(file,film.profile,'mp4');
    assert.ok(probe.ok,JSON.stringify(probe.issues));
    assert.deepEqual(eventOffsets(file,film,project.audio),r.events);
    console.log(r.id,r.frames,r.color,r.audio,'SHA-256 + FFprobe + sound OK');
  }
}

if (import.meta.main && process.argv.includes('--checked-in')) await verifyPublished();
else if (import.meta.main) {
  const ids=process.argv.slice(2);
  await runMediaMatrix(ids.length?samples.filter(s=>ids.includes(s.id)):samples,{render:!ids.length});
}
