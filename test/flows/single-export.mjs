import { ffmpegPath } from '../../src/export/media-tools.mjs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { compileFilm } from '../../src/direction/compile.js';
import { sampleFilm } from '../../src/direction/sample.js';
import { composeStems } from '../../src/audio/mix.js';
import { soundEvents } from '../../src/audio/events.js';
import { readFile,writeFile,mkdir,copyFile,readdir,mkdtemp } from 'node:fs/promises';
import { basename,join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { startEditor } from '../../tools/start.mjs';
import { createExportSession } from '../../tools/export-service.mjs';
import { hashFile } from '../../src/export/job.mjs';
import { checkFolder,keep } from './export.mjs';

const browserOptions={channel:process.env.BROWSER || 'chrome',headless:true};
const waitStatus=(page,state)=>page.waitForFunction(state=>{
  const status=document.getElementById('exportStatus');
  if (status.dataset.state==='failed') throw new Error(status.textContent);
  return status.dataset.state===state;
},state,{timeout:240000});

export async function checkSingleExport(session,fixture) {
  const {page,root,service,url}=session;
  const click=id=>page.click('#'+id);
  const folder='한글 쇼핑 광고';
  const original=join(root,'보관한 영상.txt');
  await writeFile(original,'기존 성공본',{flag:'wx'});
  const before=await hashFile(original);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(url);
  await page.click('[data-product="macbook"]');
  await page.click('[data-recipe="reveal"]');
  await click('example');
  assert.equal(await page.inputValue('#productName'),fixture);
  await click('export');
  await page.waitForFunction(()=>!document.getElementById('submitExport').disabled);
  assert.ok(await page.isChecked('#fmtMp4'));
  await page.fill('#exportFolder',folder);
  await click('measureExport');
  await waitStatus(page,'measured');
  assert.match(await page.innerText('#estimateText'),/장\/초/);
  await page.selectOption('#posterMode','manual');
  await page.fill('#posterFrame','231');
  await click('submitExport');
  await page.waitForFunction(()=>document.getElementById('exportProgress').value>10,null,{timeout:90000});
  const first=service.current;
  await click('cancelExport');
  await waitStatus(page,'cancelled');
  const state=await first.done;
  assert.equal(state.status,'cancelled');
  assert.equal(state.files.length,0);
  assert.equal(await hashFile(original),before);
  const cancelled=await readdir(join(root,folder));
  assert.equal(cancelled.length,1);
  assert.deepEqual(await readdir(join(root,folder,cancelled[0])),[]);
  console.log('PASS mid-render cancellation and empty work directory');
  await page.evaluate(()=>{
    const start=document.getElementById('submitExport');
    start.click(); start.click();
  });
  await page.waitForFunction(()=>document.getElementById('exportProgress').value>10,null,{timeout:90000});
  assert.notEqual(service.current.id,first.id);
  await page.locator('#exportDialog').screenshot({path:join(root,'panel.png'),
    mask:[page.locator('#destination')],maskColor:'#1b1d20'});
  await click('closeExport');
  await page.fill('#productName','제출 뒤에 바꾼 이름');
  await click('export');
  await waitStatus(page,'complete');
  const vertical=await service.current.done;
  assert.equal(vertical.status,'complete');
  assert.equal((await readdir(join(root,folder))).length,2);
  assert.equal(await page.locator('#exportFiles button').count(),3);
  const html=vertical.files.find(f=>f.format==='html');
  const saved=await readFile(join(vertical.root,html.path),'utf8');
  assert.ok(saved.includes(fixture) && !saved.includes('제출 뒤에 바꾼 이름'));
  assert.equal(vertical.files.find(f=>f.format==='png').frame,231);
  const event=page.waitForEvent('download');
  await page.locator('#exportFiles button').filter({hasText:'PNG'}).click();
  assert.equal(await hashFile(await (await event).path()),vertical.files.find(f=>f.format==='png').sha256);
  console.log('PASS immutable 9:16 project, duplicate clicks and verified download');
  await click('closeExport');
  await page.fill('#productName',fixture);
  await click('export');
  await page.selectOption('#exportAspect','16:9');
  await page.selectOption('#posterMode','manual');
  await page.fill('#posterFrame','231');
  await click('submitExport');
  await waitStatus(page,'complete');
  const wide=await service.current.done;
  assert.equal(wide.status,'complete');
  assert.equal(await hashFile(original),before);
  for (const f of vertical.files) assert.equal(await hashFile(join(vertical.root,f.path)),f.sha256);
  assert.deepEqual(errors,[]);
  console.log('PASS 16:9 comparison and previous file hashes');
  return [vertical,wide];
}

export async function renderAds() {
  const root=await checkFolder();
  console.log(root);
  const service=createExportSession({root});
  const editor=await startEditor({html:await readFile('dist/3D_shorts_V01.html'),session:service});
  const browser=await chromium.launch(browserOptions);
  try {
    const page=await browser.newPage({viewport:{width:1440,height:960}});
    const ads=await checkSingleExport({root,service,url:editor.url,page},'하루를 여는 노트북');
    await writeFile(join(root,'rendered.json'),JSON.stringify(ads,null,2));
    return root;
  } finally { await browser.close(); await editor.close(); }
}

function ffmpeg(args,input) {
  return execFileSync(ffmpegPath(),
    ['-v','error','-nostdin',...args,'pipe:1'],{input,windowsHide:true,maxBuffer:32*1024*1024});
}

// AAC decoding honors the MP4 skip-sample metadata. Subtract the reference
// music to measure the delay of each short effect, not the backing track.
function audioCheck(movie,project,film) {
  const bytes=ffmpeg(['-i',movie,'-map','0:a:0','-f','f32le','-ar','48000','-ac','2']);
  const pcm=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4);
  const stems=composeStems(film,project.audio.track);
  assert.ok(pcm.length>=stems.effects.length);
  const residual=new Float32Array(stems.effects.length);
  for (let i=0;i<residual.length;i++) residual[i]=pcm[i]-stems.music[i]*project.audio.musicGain;
  const checks=[];
  const step=48000/film.profile.fps;
  for (const event of soundEvents(film).filter(e=>['hinge','open','boot','key','title'].includes(e.type))) {
    let best=-1,lag=0;
    for (let shift=-2*step;shift<=2*step;shift++) {
      let xy=0,xx=0,yy=0;
      for (let i=event.sample;i<event.sample+3600;i+=4) {
        const x=stems.effects[i*2],y=residual[(i+shift)*2];
        xy+=x*y; xx+=x*x; yy+=y*y;
      }
      const correlation=xy/Math.sqrt(xx*yy);
      if (correlation>best) { best=correlation; lag=shift; }
    }
    checks.push({type:event.type,frame:event.frame,lagSamples:lag,correlation:Number(best.toFixed(4))});
    assert.ok(best>.65 && Math.abs(lag)<=step,JSON.stringify(checks));
  }
  assert.equal(checks.length,5);
  return checks;
}

async function inspectAd(browser,ad,folder,proof,name) {
  const files=[],media={};
  const video=ad.files.find(f=>f.format==='mp4');
  const {width,height,frames}=video;
  assert.equal(frames,300);
  assert.equal(video.fps,60);
  assert.equal(ad.files.length,3);
  for (const f of ad.files) {
    const isolated=join(folder,name+'-'+f.format);
    await mkdir(isolated);
    const path=join(isolated,basename(f.path));
    await copyFile(join(ad.root,f.path),path);
    assert.equal((await readdir(isolated)).length,1);
    media[f.format]=path;
    files.push(await keep(proof,ad.root,f,name+'.'+f.format));
  }
  const errors=[];
  const page=await browser.newPage({offline:true,viewport:{width:700,height:800}});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',req=>{if (/^https?:/.test(req.url())) errors.push(req.url());});
  const go=kind=>page.goto(pathToFileURL(media[kind]).href);
  await go('png');
  await page.waitForFunction(()=>document.images[0]?.naturalWidth>0);
  assert.deepEqual(await page.evaluate(()=>[document.images[0].naturalWidth,document.images[0].naturalHeight]),[width,height]);
  await go('mp4');
  await page.locator('video').evaluate(async v=>{ v.currentTime=0; await v.play(); });
  await page.waitForFunction(()=>document.querySelector('video').currentTime>.4);
  assert.deepEqual(await page.locator('video').evaluate(v=>[v.videoWidth,v.videoHeight]),[width,height]);
  await go('html');
  const project=await page.evaluate(()=>JSON.parse(document.getElementById('data').textContent).project);
  const film=compileFilm(project);
  await page.click('#play');
  await page.waitForFunction(()=>document.getElementById('seek').valueAsNumber>12);
  await page.click('#play');
  await page.goto(pathToFileURL(media.html).href+'?capture=1');
  const indices=[0,90,150,231,299];
  const w=width>height ? 512 : 288,h=height>width ? 512 : 288;
  const select=indices.map(i=>'eq(n,'+i+')').join('+');
  const scale='scale='+w+':'+h+':flags=area';
  const raw=['-pix_fmt','rgb24','-f','rawvideo'];
  const decoded=ffmpeg(['-i',media.mp4,'-vf',"select='"+select+"',"+scale,'-fps_mode','passthrough',...raw]);
  const length=w*h*3;
  assert.equal(decoded.length,length*indices.length);
  const comparisons=[];
  for (const [i,index] of indices.entries()) {
    const shot=await page.evaluate(index=>window.captureFrame({index,png:true}),index);
    const png=Buffer.from(shot.data,'base64');
    if (index===231) assert.equal(createHash('sha256').update(png).digest('hex'),await hashFile(media.png));
    const target=ffmpeg(['-i','pipe:0','-vf',scale,...raw],png);
    assert.equal(target.length,length);
    let total=0;
    for (let j=0;j<length;j++) total+=Math.abs(decoded[i*length+j]-target[j]);
    const pose=sampleFilm(film,index);
    assert.equal(shot.titleOpacity,pose.title);
    const meanError=Number((total/length).toFixed(3));
    comparisons.push({index,cut:pose.name,title:pose.title,yaw:Number(pose.yaw.toFixed(2)),meanError});
    assert.ok(meanError<6,JSON.stringify(comparisons));
  }
  await page.close();
  assert.deepEqual(errors,[]);
  const audioEvents=audioCheck(media.mp4,project,film);
  const audioLagFrames=Math.max(...audioEvents.map(e=>Math.abs(e.lagSamples)))*film.profile.fps/48000;
  console.log(name,comparisons.map(c=>c.meanError),'audio lag',audioLagFrames);
  return {width,height,frames,played:true,isolated:true,posterMatches:true,comparisons,audioEvents,audioLagFrames,files};
}

export async function reviewAds(root) {
  const ads=JSON.parse(await readFile(join(root,'rendered.json'),'utf8'));
  const folder=await mkdtemp(join(root,'단독 재생 '));
  const proof=join(folder,'proof');
  await mkdir(proof);
  console.log(proof);
  const browser=await chromium.launch(browserOptions);
  try {
    const result={browser:browser.version(),cancelled:true,singleSubmit:true,snapshot:true,previousKept:true,ads:[]};
    for (const [i,name] of ['notebook','notebook-wide'].entries()) {
      result.ads.push(await inspectAd(browser,ads[i],folder,proof,name));
    }
    await copyFile(join(root,'panel.png'),join(proof,'panel.png'));
    await writeFile(join(proof,'delivery.json'),JSON.stringify(result,null,2)+'\n');
    console.log('PASS offline HTML, MP4 and PNG in separate folders');
  } finally { await browser.close(); }
}

if (import.meta.main) await reviewAds(await renderAds());
