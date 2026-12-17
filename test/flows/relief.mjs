import assert from 'node:assert/strict';
import { mkdtemp,readFile,writeFile } from 'node:fs/promises';
import { join,resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { startEditor } from '../../tools/start.mjs';
import { createExportSession } from '../../tools/export-service.mjs';
import { playerBytes } from '../../src/export/html.mjs';
import { validSolid } from '../../src/brand/solid.js';
import { validRange } from '../../src/brand/view.js';

const root=await mkdtemp(resolve('dist/relief-'));
const file=resolve('dist/3D_shorts_V01.html');
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true});
const errors=[];
let server;
console.log(root);
try {
  const page=await browser.newPage({offline:true,viewport:{width:1440,height:970}});
  page.setDefaultTimeout(45000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(server?.url??'local:')) errors.push(r.url());});
  const click=id=>page.click('#'+id);
  const save=async()=>{
    const pending=page.waitForEvent('download');
    await click('save');
    return JSON.parse(await readFile(await(await pending).path(),'utf8'));
  };
  await page.goto(pathToFileURL(file).href);
  // An unknown object, internal hole, two colours and fine repeating stripes.
  const picture=await page.evaluate(()=>{
    const c=Object.assign(document.createElement('canvas'),{width:500,height:420});
    const g=c.getContext('2d');
    g.fillStyle='#d54d2b';
    g.beginPath();
    g.roundRect(270,82,186,214,61);g.roundRect(295,117,126,144,40);
    g.fill('evenodd');
    g.beginPath();g.roundRect(44,46,302,328,[12,12,68,68]);g.fill();
    g.fillStyle='#f58740';
    for(let i=0;i<17;i++) g.fillRect(71+i*15,108,7,155);
    return c.toDataURL().split(',')[1];
  });
  const sample={name:'loop.png',mimeType:'image/png',buffer:Buffer.from(picture,'base64')};
  await page.setInputFiles('#photoInput',sample);
  await page.locator('#photoLift').click();
  await page.waitForSelector('#storyApply:enabled');
  assert.ok(await page.isChecked('#storyBuild'));
  assert.ok(await page.isHidden('#storyModel'));
  await click('storyBuild');
  assert.ok(await page.isVisible('#storyModel'));
  await click('storyBuild');
  for(const width of [390,320,1440]){
    await page.setViewportSize({width,height:920});
    assert.ok(await page.locator('#storyDialog').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  }
  await click('storyRetouch');
  const pos=await page.locator('#touchCanvas').boundingBox();
  const point=()=>page.mouse.click(pos.x+pos.width*.38,pos.y+pos.height*.5);
  await point();await click('touchRestore');await point();await click('touchUndo');
  await click('touchApply');
  await page.waitForFunction(()=>document.getElementById('storyInfo').textContent.includes('직접'));
  const erased=await page.locator('#storyImage').evaluate(async img=>{
    await img.decode();
    const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;
    const g=c.getContext('2d');g.drawImage(img,0,0);
    return g.getImageData(154,172,1,1).data[3];
  });
  assert.equal(erased,0);
  await click('storyRetouch');await click('touchUndo');await click('touchApply');
  await page.selectOption('#storyFinish','gloss');
  await page.fill('#storyAmount','73');
  await page.fill('#storyName','루프 머그');
  await page.fill('#storyCaption','한 손에 담은 색');
  await click('storyApply');
  await page.waitForSelector('#storyRemove');
  assert.ok(await page.isHidden('#renderError'));
  const project=await save();
  assert.deepEqual(project.story.relief,{amount:73,finish:'gloss'});
  assert.equal(project.story.items.length,1);
  await click('quickStory');
  assert.equal(await page.inputValue('#storyFinish'),'gloss');
  await click('storyApply');
  assert.deepEqual(await save(),project);
  await click('openBoard');
  await page.waitForSelector('#boardRows canvas');
  assert.equal(await page.locator('#boardRows canvas').count(),21);
  await click('closeBoard');
  const path=join(root,'player.html');
  project.direction.background='black';
  await writeFile(path,await playerBytes({project}));
  await page.goto(pathToFileURL(path).href+'?capture=1');
  const result=await page.evaluate(async raster=>{
    await window.studioReady;
    const image=new Image();image.src='data:image/png;base64,'+raster;await image.decode();
    const c=Object.assign(document.createElement('canvas'),{width:1080,height:1920});
    const g=c.getContext('2d',{willReadFrequently:true});
    const screen=document.getElementById('screen');
    const frames=[0,340,615,914,1300,1750,2399,0].map(index=>{
      window.captureFrame({index});
      g.drawImage(screen,0,0);
      return c.toDataURL('image/jpeg',.5);
    });
    const pixels=g.getImageData(0,0,1080,1920).data;
    const mask=i=>pixels[i]>145 && pixels[i]>pixels[i+1]*1.4;
    let x0=1080,y0=1920,x1=0,y1=0;
    for(let i=0;i<pixels.length;i+=4) if(mask(i)){
      const x=i/4%1080,y=Math.floor(i/4320);
      x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);
    }
    const w=x1-x0+1,h=y1-y0+1;
    g.clearRect(0,0,c.width,c.height);
    g.drawImage(image,44,46,412,328,x0,y0,w,h);
    const truth=g.getImageData(0,0,1080,1920).data;
    let match=0,union=0,count=0,error=0;
    for(let i=0;i<pixels.length;i+=4) {
      const a=mask(i),b=truth[i+3]>127;
      if(a||b) union++;
      if(a&&b) {
        match++;
        if(truth[i+3]===255) for(let j=0;j<3;j++) {error+=Math.abs(pixels[i+j]-truth[i+j]);count++;}
      }
    }
    return {iou:match/union,error:error/count,ratio:w/h,unique:new Set(frames).size,repeat:frames[0]===frames.at(-1)};
  },picture);
  console.log('Front view vs synthetic input',result);
  assert.equal(result.unique,7);
  assert.ok(result.repeat && result.iou>.978 && result.error<9 && Math.abs(result.ratio-412/328)<.025);
  if(process.argv.includes('--ai')){
    await page.context().setOffline(false);
    server=await startEditor({html:await readFile(file),session:createExportSession({root})});
    await page.goto(server.url);
    await click('quickStory');
    await page.setInputFiles('#storyFiles','evidence/products/ten/watch-9x16.jpg');
    await page.waitForSelector('#storyApply:enabled',{timeout:145000});
    assert.equal(await page.inputValue('#storyMask'),'smart');
    const ratio=await page.locator('#storyImage').evaluate(async img=>{
      await img.decode();
      return img.naturalWidth/img.naturalHeight;
    });
    assert.ok(ratio>.50&&ratio<.63,'Check cropped watch edges and title remnants '+ratio);
    assert.ok(await page.isChecked('#storySpin'));
    await click('storyApply');
    await page.waitForSelector('#storyRemove',{timeout:190000});
    const ai=await save();
    assert.ok(validRange(ai.story.relief.depth));
    assert.ok(validSolid(ai.story.relief.solid));
    await writeFile(join(root,'watch.json'),JSON.stringify(ai));
    await page.context().setOffline(true);
    await page.goto(pathToFileURL(file).href);
    await page.setInputFiles('#file',join(root,'watch.json'));
    await page.waitForSelector('#storyRemove');
    assert.deepEqual(await save(),ai);
    assert.ok(await page.isHidden('#renderError'));
    console.log('PASS AI mask, relative depth, offline reopen and original texture');
  }
  assert.deepEqual(errors,[]);
  console.log('PASS standalone, retouch, save, camera, seven shots and exact replay');
} finally {await browser.close();await server?.close();}
