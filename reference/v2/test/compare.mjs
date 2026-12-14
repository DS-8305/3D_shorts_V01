import {chromium} from 'playwright-core';
import {mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,channel:process.env.BROWSER||'chrome'});
try{
 const errors=[],external=[];
 const p=await browser.newPage({viewport:{width:1440,height:860},offline:true});
 p.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url())});
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errors.push(m.text().slice(0,550))});
 await mkdir('checks',{recursive:true});
 await p.addInitScript(()=>{
   window.cues=[];
   const start=AudioBufferSourceNode.prototype.start;
   AudioBufferSourceNode.prototype.start=function(...args){
     window.cues.push([this.buffer.length,this.playbackRate.value]);return start.apply(this,args);
   };
 });
 await p.goto(pathToFileURL(resolve('MacBook-M6-Pro-Compare.html')).href);
 assert.deepEqual(errors,[]);
 assert.equal(await p.isVisible('#message'),false);
 const seek=()=>p.$eval('#seek',s=>+s.value);
 const shot=i=>p.locator('#shots button').nth(i).click();
 const view=k=>p.locator('[data-view="'+k+'"]').click();
 const snap=id=>p.screenshot({path:'checks/'+id+'.jpg',quality:91});
 assert.equal(await p.locator('#shots button').count(),10);
 await shot(8);
 assert.equal(await seek(),1950);
 await snap('pair');await view('wipe');await shot(5);
 const move=await p.locator('#divider').boundingBox();
 await p.mouse.move(move.x+17,move.y+move.height/2);
 await p.mouse.down();await p.mouse.move(move.x+117,move.y+108,{steps:5});await p.mouse.up();
 assert.ok(Number(await p.getAttribute('#divider','aria-valuenow'))>51);
 await snap('wipe');
 assert.ok(await p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1));
 await p.click('#next');assert.equal(await seek(),1011);
 await p.click('#prev');assert.equal(await seek(),1010);
 await p.keyboard.press('ArrowRight');assert.equal(await seek(),1011);
 await view('one');assert.equal(await p.isVisible('#new'),false);
 await view('two');assert.equal(await p.isVisible('#old'),false);
 await view('pair');
 await p.selectOption('#rate','0.5');await p.selectOption('#audio','v2');
 await p.click('#play');
 await p.waitForFunction(()=>window.cues.length>0);
 assert.deepEqual(await p.evaluate(()=>window.cues[0]),[996800,.5]);
 await p.selectOption('#rate','0.25');
 await p.waitForFunction(()=>window.cues.length>1);
 assert.deepEqual(await p.evaluate(()=>window.cues.at(-1)),[996800,.25]);
 await p.selectOption('#audio','v1');
 await p.waitForFunction(()=>window.cues.length>2);
 assert.deepEqual(await p.evaluate(()=>window.cues.at(-1)),[996800,.25]);
 await p.selectOption('#audio','mute');
 await shot(7);
 for(const [width,height] of [[1280,720],[390,844],[360,780],[844,390]]){
   await p.setViewportSize({width,height});
   const w=await p.evaluate(()=>document.documentElement.scrollWidth);
   assert.ok(w<=width+1,'horizontal overflow at '+width+' px, got '+w);
   if(width===390||width===1280)await snap('comparison-'+width);
 }
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log('PASS: no network, two-up and wipe, solo, frame stepping, ten scenes, speed, V1/V2 audio, mobile');
}finally{await browser.close()}
