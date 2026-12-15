import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync,readFileSync,writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { compileFilm } from '../../src/direction/compile.js';
import { mixFilmAudio } from '../../src/audio/mix.js';
import { startEditor } from '../../tools/start.mjs';

const dir='evidence/editor';
const example='fixtures/projects/editor-example.json';
const hash=data=>createHash('sha256').update(data).digest('hex');
const viewport={width:1440,height:960};

// Keep the real audio graph. Observe source lifetime, the offset handed to
// Web Audio and the final stereo mix before it reaches the output device.
function listen() {
  const sources=new Set();
  const probe=window.probe={max:0,starts:[]};
  const proto=AudioBufferSourceNode.prototype;
  const {start,stop}=proto;
  const {connect}=AudioNode.prototype;
  AudioNode.prototype.connect=function(node,...args) {
    if (node===this.context.destination) {
      const analyser=this.context.createAnalyser();
      connect.call(this,analyser);
      probe.peak=()=>{
        const x=new Float32Array(analyser.fftSize);
        analyser.getFloatTimeDomainData(x);
        return Math.max(...x.map(Math.abs));
      };
    }
    return connect.call(this,node,...args);
  };
  proto.start=function(when,offset,...args) {
    start.call(this,when,offset,...args);
    sources.add(this);
    probe.max=Math.max(probe.max,sources.size);
    probe.rate=this.buffer.sampleRate;
    probe.channels=this.buffer.numberOfChannels;
    probe.music=this.buffer.getChannelData(0).some(v=>v!==0);
    probe.effects=this.buffer.getChannelData(2).some(v=>v!==0);
    const displayed=document.getElementById('seek').valueAsNumber;
    const audio=(offset+this.context.currentTime-when)*60;
    probe.starts.push({frame:displayed,audioFrame:audio,errorFrames:Math.abs(audio-displayed)});
    probe.active=sources.size;
  };
  proto.stop=function(...args) {
    stop.apply(this,args);
    sources.delete(this);
    probe.active=sources.size;
  };
}

function wav(project) {
  const pcm=mixFilmAudio(compileFilm(project),project.audio);
  const buffer=Buffer.alloc(44+pcm.length*2);
  buffer.write('RIFF');
  buffer.writeUInt32LE(buffer.length-8,4);
  buffer.write('WAVEfmt ',8);
  buffer.writeUInt32LE(16,16);
  buffer.writeUInt16LE(1,20);
  buffer.writeUInt16LE(2,22);
  buffer.writeUInt32LE(48000,24);
  buffer.writeUInt32LE(192000,28);
  buffer.writeUInt16LE(4,32);
  buffer.writeUInt16LE(16,34);
  buffer.write('data',36);
  buffer.writeUInt32LE(buffer.length-44,40);
  for (const [i,value] of pcm.entries()) buffer.writeInt16LE(Math.round(32767*value),44+i*2);
  return buffer;
}

async function frameHash(page,index) {
  // Read within the render task while the WebGL drawing buffer is valid.
  const pixels=await page.evaluate(index=>{
    const seek=document.getElementById('seek');
    seek.value=index;
    seek.dispatchEvent(new Event('input'));
    return document.getElementById('live').toDataURL();
  },index);
  assert.ok(pixels.length>8000,'빈 미리보기');
  return hash(pixels);
}

async function download(page) {
  const event=page.waitForEvent('download');
  await page.click('#save');
  return readFileSync(await (await event).path(),'utf8');
}
async function open(page,text) {
  const event=page.waitForEvent('filechooser');
  await page.click('#open');
  await (await event).setFiles({name:'studio.json',mimeType:'application/json',buffer:Buffer.from(text)});
}

export async function runEditorFlow(session,fixture) {
  const {browser,url}=session;
  const errors=[];
  const result={browser:browser.version(),files:[]};
  async function visit(noGL=false) {
    const page=await browser.newPage({viewport});
    await page.addInitScript(listen);
    if (noGL) await page.addInitScript(()=>{
      const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args) {
        return type.startsWith('webgl') ? null : get.call(this,type,...args);
      };
    });
    page.setDefaultTimeout(16000);
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',route=>{
      const path=route.request().url();
      if (path===url || path.startsWith('blob:')) return route.continue();
      errors.push(path);
      return route.abort();
    });
    await page.goto(url);
    return page;
  }
  const page=await visit();
  const click=selector=>page.locator(selector).click();
  const frame=async()=>Number(await page.inputValue('#seek'));
  const ready=()=>page.waitForFunction(()=>!document.getElementById('openBoard').disabled);
  const active=()=>page.waitForFunction(()=>document.getElementById('run').dataset.playing==='true');
  const keyCount=()=>page.locator('#keyList div').count();
  const live=page.locator('#live');
  const select=(id,value)=>page.selectOption('#'+id,value);
  const seek=index=>page.locator('#seek').fill(String(index));
  async function drag(tool,dx,dy) {
    await click('[data-tool="'+tool+'"]');
    await live.scrollIntoViewIfNeeded();
    const b=await live.boundingBox();
    const x=b.x+b.width*.5,y=b.y+b.height*.5;
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(x+dx,y+dy,{steps:6});
    await page.mouse.up();
  }

  await ready();
  assert.equal(await page.locator('#cuts canvas').count(),3);
  const spec=await page.innerText('#spec');
  const initial=await frameHash(page,231);
  await click('#safe');
  assert.ok(await page.isVisible('#guides'));
  assert.ok(await page.locator('#guides').evaluate(e=>e.parentNode===document.getElementById('live').parentNode));
  assert.equal(await frameHash(page,231),initial);
  result.guidesOutsideCanvas=true;
  await click('#safe');
  const oldHeight=await live.evaluate(c=>c.height);
  await select('quality','light');
  assert.ok(await live.evaluate(c=>c.height)<oldHeight);
  await page.setViewportSize({width:1110,height:800});
  await select('quality','high');
  assert.equal(await page.innerText('#spec'),spec);
  await page.setViewportSize(viewport);
  await page.waitForFunction(h=>document.getElementById('live').height===h,oldHeight);
  assert.equal(await frameHash(page,231),initial);
  await page.fill('#widthMm','-5');
  assert.equal(await page.getAttribute('#widthMm','aria-invalid'),'true');
  assert.ok(await page.isDisabled('#save'));
  assert.equal(await frameHash(page,231),initial);
  await click('#titleTab');
  await click('#liveTab');
  assert.equal(await frameHash(page,231),initial);
  await click('#recover');
  for (const n of ['테스트','초여름','산뜻한 유자']) await page.fill('#productName',n);
  await ready();
  assert.notEqual(await frameHash(page,231),initial);
  assert.equal(JSON.parse(await download(page)).brand.productName,'산뜻한 유자');
  await click('#new');
  assert.equal(await frameHash(page,231),initial);
  result.invalidKept=true;
  console.log('PASS preview, guides, valid draft and rapid input');

  for (const cut of ['intro','action','hero']) {
    await click('[data-cut="'+cut+'"]');
    assert.equal(await page.getAttribute('#cuts [aria-pressed=true]','data-cut'),cut);
    const here=await frame();
    await click('#forward');
    assert.equal(await frame(),here+1);
    await click('#back');
    assert.equal(await frame(),here);
  }
  await seek(299);
  await click('#forward');
  assert.equal(await frame(),299);
  await click('#loop');
  await seek(290);
  await click('#run');
  await page.waitForFunction(()=>document.getElementById('run').getAttribute('aria-label')==='재생');
  assert.equal(await frame(),299);
  await click('#loop');
  result.timeline=true;

  await click('#reset');
  await click('#run');
  await active();
  await page.waitForFunction(()=>window.probe.peak()>.002);
  const seeks=[];
  for (const target of [86,177,12]) {
    await seek(target);
    await active();
    const read=await page.evaluate(()=>window.probe.starts.at(-1));
    assert.equal(read.frame,target);
    assert.ok(read.errorFrames<=1,JSON.stringify(read));
    seeks.push(read);
  }
  const starts=await page.evaluate(()=>window.probe.starts.length);
  await click('#mute');
  await page.waitForFunction(()=>window.probe.peak()<.0001);
  await click('#mute');
  await page.waitForFunction(()=>window.probe.peak()>.002);
  assert.equal(await page.evaluate(()=>window.probe.starts.length),starts);
  const stats=await page.evaluate(()=>{
    const p=window.probe;
    Object.defineProperty(document,'hidden',{value:true,configurable:true});
    document.dispatchEvent(new Event('visibilitychange'));
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
    return {active:p.active,rate:p.rate,channels:p.channels};
  });
  assert.equal(stats.active,0);
  assert.equal(stats.channels,4);
  assert.equal(stats.rate,48000);
  const resume=await frame();
  await click('#run');
  await active();
  assert.equal(await page.evaluate(()=>window.probe.starts.at(-1).frame),resume);
  await select('track','none');
  await active();
  assert.deepEqual(await page.evaluate(()=>[window.probe.music,window.probe.effects]),[false,true]);
  await select('track','pulse');
  await active();
  assert.deepEqual(await page.evaluate(()=>[window.probe.music,window.probe.effects]),[true,true]);
  await click('#run');
  Object.assign(result,{seeks,audioRate:stats.rate,hiddenPaused:true});
  console.log('PASS real audio, three seeks, gain, visibility and resume');

  await click('[data-product="macbook"]');
  await click('#example');
  await click('[data-recipe="reveal"]');
  await select('background','black');
  await click('#ratios [value="9:16"]');
  const laptop=JSON.parse(await download(page));
  assert.equal(laptop.direction.background,'black');
  assert.match(laptop.brand.productName,/[가-힣]/);
  assert.equal(laptop.output.aspect,'9:16');
  await click('#run');
  await active();
  await page.waitForFunction(()=>window.probe.peak()>.002);
  await click('#run');

  await click('[data-product="cosmetic"]');
  await click('[data-recipe="reveal"]');
  await click('#example');
  await click('[data-cut="action"]');
  await click('#keyEditor summary');
  await click('[data-tool="focus"]');
  await live.click();
  assert.equal(await keyCount(),1);
  assert.notEqual(await page.inputValue('#focusOffset'),'0');
  await click('#undo');
  assert.equal(await keyCount(),0);
  await drag('rotate',46,-21);
  assert.equal(await keyCount(),1);
  await click('#undo');
  assert.equal(await keyCount(),0);
  await click('#redo');
  assert.equal(await keyCount(),1);
  await click('#cutStart');
  await drag('pan',16,-15);
  await click('#cutEnd');
  await drag('zoom',0,-19);
  assert.equal(await keyCount(),3);
  const edited=JSON.parse(await download(page)).direction.overrides;
  assert.ok(edited.some(k=>k.panX>0) && edited.some(k=>k.zoom>1));
  await click('#undo');
  await click('#undo');
  assert.equal(await keyCount(),1);
  await click('#redo');
  assert.equal(await keyCount(),2);
  await click('#redo');
  for (let i=2;i>=0;i--) {
    await page.locator('#keyList div').first().locator('button').last().click();
    assert.equal(await keyCount(),i);
  }
  for (let i=1;i<=3;i++) {
    await click('#undo');
    assert.equal(await keyCount(),i);
  }
  await select('style','luxury');
  assert.equal(await keyCount(),3);
  assert.equal(await page.locator('#cuts [data-locked="true"]').count(),1);
  await click('[data-cut="action"]');
  await click('#unpin');
  assert.equal(await keyCount(),0);
  await click('#undo');
  assert.equal(await keyCount(),3);
  await click('[data-cut="action"]');
  await select('easing','linear');
  await click('#pinKey');
  assert.equal(await keyCount(),3);
  result.cameraDrag=result.history=true;
  console.log('PASS three mouse gestures, key removal, undo/redo and style');

  await select('track','ambient');
  for (const [id,x] of [['musicGain',.46],['fxGain',.72]]) {
    const input=page.locator('#'+id);
    const box=await input.boundingBox();
    await input.click({position:{x:box.width*x,y:box.height*.5}});
  }
  await click('#mute');
  const muted=JSON.parse(await download(page)).audio;
  assert.ok(muted.muted && muted.musicGain!==.65 && muted.fxGain!==.8);
  await click('#mute');
  await click('#run');
  await active();
  await page.waitForFunction(()=>window.probe.peak()>.002);
  await click('#run');
  result.maxActiveSources=await page.evaluate(()=>window.probe.max);
  assert.equal(result.maxActiveSources,1);
  await click('[data-cut="action"]');
  await click('#safe');
  await page.screenshot({fullPage:true,path:dir+'/camera.jpg',quality:92});
  await click('#safe');
  await click('#keyEditor summary');
  const saved=await download(page);
  const project=JSON.parse(saved);
  assert.equal(project.product.id,'cosmetic');
  assert.equal(project.direction.overrides.length,3);
  assert.equal(project.audio.track,'ambient');
  assert.deepEqual(project.audio,{...muted,muted:false});
  await open(page,'{broken');
  await page.locator('#errors').waitFor({state:'visible'});
  assert.equal(await download(page),saved);
  await click('#recover');
  assert.equal(await download(page),saved);
  const indices=[0,150,299];
  const pixels=[];
  for (const index of indices) pixels.push(await frameHash(page,index));
  assert.equal(new Set(pixels).size,3);
  await page.close();

  const fresh=await visit();
  await open(fresh,saved);
  await fresh.waitForFunction(()=>document.querySelectorAll('#keyList div').length===3);
  assert.equal(await download(fresh),saved);
  for (const [i,index] of indices.entries()) assert.equal(await frameHash(fresh,index),pixels[i]);
  result.reopenedFrames=indices;
  result.canvasHashes=pixels;
  await fresh.click('#run');
  await fresh.waitForFunction(()=>window.probe.peak?.()>.002);
  await fresh.click('#run');
  await fresh.setViewportSize({width:390,height:844});
  await fresh.click('#cuts [data-cut="hero"]');
  assert.equal(await fresh.evaluate(()=>document.documentElement.scrollWidth),390);
  await fresh.screenshot({fullPage:true,path:dir+'/mobile.jpg',quality:92});
  await fresh.close();

  const missing=await visit(true);
  assert.match(await missing.innerText('#renderError'),/WebGL 2/);
  assert.ok(await missing.isVisible('#renderError'));
  result.webglMessage=true;
  await missing.close();
  assert.deepEqual(errors,[]);
  result.externalRequests=0;
  writeFileSync(example,saved);
  writeFileSync(dir+'/pulse.wav',wav(fixture));
  writeFileSync(dir+'/ambient.wav',wav(project));
  for (const path of [example,...['camera.jpg','mobile.jpg','pulse.wav','ambient.wav'].map(name=>dir+'/'+name)]) {
    result.files.push({path,sha256:hash(readFileSync(path))});
  }
  console.log('PASS fresh session, three matching frames, JSON, audio, mobile, WebGL message');
  return result;
}

if (import.meta.main) {
  mkdirSync(dir,{recursive:true});
  const session=await startEditor({html:readFileSync('dist/3D_shorts_V01.html')});
  let browser;
  try {
    browser=await chromium.launch({channel:process.env.BROWSER || 'chrome',headless:true});
    const fixture=JSON.parse(readFileSync('fixtures/projects/can.json','utf8'));
    const result=await runEditorFlow({...session,browser},fixture);
    writeFileSync(dir+'/results.json',JSON.stringify(result,null,2)+'\n');
  } finally {
    await browser?.close();
    await session.close();
  }
}
