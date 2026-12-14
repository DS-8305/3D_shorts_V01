// Integration check using a private, offline Chromium context.
import {chromium} from 'playwright-core';
import {mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,channel:process.env.BROWSER||'chrome'});
try{
 await mkdir('checks',{recursive:true});
 const p=await browser.newPage({viewport:{width:1920,height:1080},offline:true});
 const issues=[],external=[];
 p.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url())});
 p.on('pageerror',e=>issues.push(e.message));
 p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')issues.push(m.text().slice(0,400))});
 await p.addInitScript(()=>{
   window.started=0;
   const real=AudioBufferSourceNode.prototype.start;
   AudioBufferSourceNode.prototype.start=function(...args){
     if(this.buffer?.numberOfChannels===2&&this.buffer?.length===996800)window.started++;
     return real.apply(this,args)
   };
 });
 await p.goto(pathToFileURL(resolve('MacBook-M6-Pro-V2.html')).href);
 assert.equal(await p.isVisible('#notice'),false);
 const t=()=>p.$eval('#seek',s=>+s.value);
 const key=k=>p.keyboard.press(k);
 await p.waitForFunction(()=>+document.querySelector('#seek').value>.1);
 await key('m');
 await p.waitForFunction(()=>window.started>=1,null,{timeout:15000});
 await key('k');
 let stop=await t();
 await p.waitForTimeout(190);assert.equal(await t(),stop);
 await key('Shift+ArrowRight');assert.ok(Math.abs((await t())-stop-1/120)<.001);
 await key('ArrowLeft');
 await p.locator('#seek').evaluate(slider=>{
    slider.value=15.9;slider.dispatchEvent(new Event('input',{bubbles:true}))
 });
 assert.ok(Math.abs((await t())-15.9)<.001);
 await p.screenshot({path:'checks/player.png'});
 await key('r');
 await p.waitForFunction(()=>+document.querySelector('#seek').value>.07);
 assert.ok((await t())<1);
 await key('m');
 assert.equal(await p.getAttribute('#audio','aria-label'),'소리 켜기');
 if(await p.evaluate(()=>document.fullscreenEnabled)){
   await key('f');
   await p.waitForFunction(()=>!!document.fullscreenElement);
   await key('f');
   await p.waitForFunction(()=>!document.fullscreenElement);
 }
 await p.setViewportSize({width:390,height:844});
 const rect=await p.locator('canvas').boundingBox();
 assert.ok(Math.abs(rect.width/rect.height-16/9)<.003);
 assert.equal(await p.evaluate(()=>document.body.scrollWidth),390);
 await p.setViewportSize({width:1440,height:900});
 await p.mouse.move(120,120);
 await p.click('#play');
 assert.equal(await p.getAttribute('#play','aria-label'),'재생');
 await p.click('#replay');
 await p.waitForFunction(()=>+document.querySelector('#seek').value>.3);
 assert.equal(await p.getAttribute('#play','aria-label'),'일시 정지');
 await p.waitForFunction(()=>document.body.classList.contains('idle'));
 await p.waitForTimeout(430);
 assert.equal(await p.$eval('nav',n=>getComputedStyle(n).opacity),'0');
 const playback=await p.evaluate(async()=>{
   const a=performance.now();let frames=0;
   while(performance.now()-a<1800){await new Promise(requestAnimationFrame);frames++}
   return [document.querySelector('canvas').width,Math.round(frames*1000/(performance.now()-a))];
 });
 console.log('Canvas width and measured interactive FPS',playback);
 await key('k');
 const slider=await p.locator('#seek').boundingBox();
 await p.mouse.move(slider.x+slider.width*.3,slider.y+slider.height*.5);
 await p.mouse.down();
 await p.mouse.move(slider.x+slider.width*.8,slider.y+slider.height*.5,{steps:4});
 await p.mouse.up();
 assert.ok(Math.abs(await t()-16.61)<.58);
 assert.equal(await p.getAttribute('#play','aria-label'),'재생');
 await key('k');
 await p.locator('#seek').evaluate(slider=>{
   slider.value=20.64;slider.dispatchEvent(new Event('input',{bubbles:true}))
 });
 await p.waitForFunction(()=>+document.querySelector('#seek').value<1.25);
 assert.deepEqual(issues,[]);assert.deepEqual(external,[]);
 console.log('PASS: offline playback, stereo, pause, frame step, seek, replay, resize, fullscreen, auto-hide, pointer seek, looping');
}finally{await browser.close()}
