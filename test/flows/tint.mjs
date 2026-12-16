import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { readFile,mkdtemp } from 'node:fs/promises';
import { resolve,join } from 'node:path';
import { pathToFileURL } from 'node:url';

const dir=await mkdtemp(resolve('dist/tint-tests-'));
console.log(dir);
const b=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true});
const errors=[];
try {
  const page=await b.newPage({offline:true,viewport:{width:1400,height:960}});
  page.setDefaultTimeout(30000);
  page.on('pageerror',e=>{console.error(e.message);errors.push(e.message);});
  page.on('console',e=>{if(e.type()==='error') errors.push(e.text());});
  const click=id=>page.click('#'+id);
  const save=async()=>{
    const event=page.waitForEvent('download');
    await click('save');
    return JSON.parse(await readFile(await(await event).path(),'utf8'));
  };
  await page.goto(pathToFileURL(resolve('dist/3D_shorts_V01.html')).href);
  await page.click('[data-product="cosmetic"]');
  assert.equal(await page.inputValue('#cosmeticShape'),'jar');
  await page.selectOption('#cosmeticShape','tint');
  assert.equal(await page.inputValue('#widthMm'),'24');
  await page.fill('#relief','34');
  await page.selectOption('#surfaceFinish','matte');
  assert.equal((await save()).product.options.relief,34);
  await page.selectOption('#cosmeticShape','jar');
  await click('undo');
  assert.equal((await save()).product.options.finish,'matte');
  await page.setInputFiles('#file','examples/tint.json');
  await page.waitForFunction(()=>document.getElementById('seek').max==='2399');
  const project=await save();
  assert.deepEqual(project,JSON.parse(await readFile('examples/tint.json')));
  await click('quickStory');
  // Synthetic pair of coloured tubes exercises the same importer on any OS.
  const long=await page.evaluate(()=>{
    const c=Object.assign(document.createElement('canvas'),{width:800,height:8000});
    const g=c.getContext('2d');
    g.fillStyle='#ddd';g.fillRect(0,0,800,8000);
    g.fillStyle='#b33258';g.fillRect(225,3600,350,800);
    return c.toDataURL().split(',')[1];
  });
  await page.setInputFiles('#storyFiles',{name:'long.png',mimeType:'image/png',buffer:Buffer.from(long,'base64')});
  await page.waitForSelector('#storyOffset:visible');
  await page.locator('#storyOffset').evaluate(el=>{
    el.value=Number(el.max)/2;
    el.dispatchEvent(new Event('input'));
  });
  const area=await page.locator('#storyRegion').boundingBox();
  await page.mouse.move(area.x+area.width*.4,area.y+area.height*.24);
  await page.mouse.down();
  await page.mouse.move(area.x+area.width*.6,area.y+area.height*.76);
  await page.mouse.up();
  await page.waitForFunction(()=>{
    const img=document.getElementById('storyImage');
    return !img.hidden && img.complete && img.naturalHeight>500;
  });
  assert.equal(await page.inputValue('#storyMask'),'original');
  await click('storyDelete');
  const picture=await page.evaluate(()=>{
    const c=Object.assign(document.createElement('canvas'),{width:450,height:540});
    const g=c.getContext('2d');
    g.fillStyle='#f4e9ea';g.fillRect(0,0,450,540);
    for(const [i,color] of ['#c45365','#932551'].entries()){
      g.fillStyle='#ccc9ce';g.fillRect(70+i*190,55,120,430);
      g.fillStyle=color;g.fillRect(96+i*190,160,68,300);
    }
    return c.toDataURL().split(',')[1];
  });
  await page.setInputFiles('#storyFiles',{name:'pair.png',mimeType:'image/png',buffer:Buffer.from(picture,'base64')});
  await page.waitForSelector('#storyApply:enabled');
  assert.equal(await page.inputValue('#storyModel'),'lipTint');
  assert.equal(await page.inputValue('#storyColor'),'#c45365');
  await click('storySample');
  const box=await page.locator('#storyImage').boundingBox();
  await page.mouse.click(box.x+box.width*.5+95*Math.min(box.width/450,box.height/540),box.y+box.height*.5);
  assert.equal(await page.inputValue('#storyColor'),'#932551');
  await click('storyApply');
  await page.waitForSelector('#storyRemove');
  assert.equal((await save()).product.options.color,'#932551');
  await click('quickStory');
  assert.equal(await page.inputValue('#storyModel'),'lipTint');
  await click('storyClose');
  await click('export');
  await page.locator('#fmtHtml').check();
  await page.locator('#fmtPng').uncheck();
  await click('submitExport');
  await page.waitForFunction(()=>document.getElementById('exportStatus').dataset.state==='complete');
  const saving=page.waitForEvent('download');
  await page.locator('#exportFiles a').filter({hasText:'HTML'}).click();
  const player=join(dir,'play.html');
  await (await saving).saveAs(player);
  await page.goto(pathToFileURL(player).href+'?capture=1');
  const samples=await page.evaluate(async()=>{
    await window.studioReady;
    const c=Object.assign(document.createElement('canvas'),{width:72,height:128});
    const g=c.getContext('2d');
    return [30,380,640,1160,1320,1850,2300,380].map(index=>{
      window.captureFrame({index});
      g.drawImage(document.getElementById('screen'),0,0,72,128);
      return c.toDataURL();
    });
  });
  assert.equal(samples[1],samples.at(-1));
  assert.equal(new Set(samples).size,7);
  assert.deepEqual(errors,[]);
  console.log('PASS container settings, undo, colour sampling, reload and stable WebGL seeks');
} finally {await b.close();}
