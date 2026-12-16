import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { readFile,mkdtemp } from 'node:fs/promises';
import { join,resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { withStudioPage } from '../matrix/studio-page.mjs';
import { template } from '../matrix/coverage.mjs';
import { catalog } from '../../src/products/catalog.js';
import { surfaces } from '../../src/brand/photo.js';
import { parseProject } from '../../src/project/schema.js';
import { runQueue,renderJob } from '../../src/batch/queue.mjs';
import { expandBatch } from '../../src/batch/expand.mjs';
import { checkpoint,readCheckpoint } from '../../src/batch/checkpoint.mjs';
import { restoreQueue } from '../../src/batch/recover.mjs';

const root=await mkdtemp(resolve('dist/photo-tests-'));
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true});
const errors=[];
let project;
try {
  const page=await browser.newPage({viewport:{width:1440,height:985},offline:true});
  page.setDefaultTimeout(15000);
  page.on('request',r=>{if (/^https?:/.test(r.url())) errors.push(r.url());});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if (m.type()==='error') errors.push(m.text());});
  const editor=pathToFileURL(resolve('dist/3D_shorts_V01.html')).href;
  await page.goto(editor);
  await page.setInputFiles('#photoInput',{name:'bad.jpg',mimeType:'image/jpeg',buffer:Buffer.from('not an image')});
  await page.waitForFunction(()=>document.querySelector('#photoHint').textContent.includes('또는'));
  assert.ok(await page.isHidden('#photoTools'));
  await page.evaluate(()=>{
    const c=document.createElement('canvas');
    c.width=c.height=64;
    c.getContext('2d').fillRect(0,0,64,64);
    const payload=new DataTransfer();
    payload.items.add(new File([Uint8Array.from(atob(c.toDataURL().split(',')[1]),s=>s.charCodeAt(0))],
      'paste.png',{type:'image/png'}));
    document.dispatchEvent(new ClipboardEvent('paste',{clipboardData:payload}));
  });
  await page.waitForSelector('#photoDialog[open]');
  await page.click('#photoApply');
  await page.waitForSelector('#photoTools');
  assert.match(await page.textContent('#photoHint'),/64 × 64/);
  await page.setInputFiles('#photoInput','evidence/products/ten/can-9x16.jpg');
  await page.waitForSelector('#photoDialog[open]');
  await page.fill('#cropX','2000');
  assert.ok(await page.isDisabled('#photoApply'));
  await page.click('#photoReset');
  const frame=await page.locator('#cropFrame').boundingBox();
  const point=(a,b)=>page.mouse.move(frame.x+frame.width*a,frame.y+frame.height*b);
  await point(.15,.38);
  await page.mouse.down();
  await point(.85,.97);
  await page.mouse.up();
  assert.ok(Number(await page.inputValue('#cropW'))<900);
  for (const [i,key] of [...'XYWH'].entries()) await page.fill('#crop'+key,String([150,724,780,1140][i]));
  await page.click('#photoApply');
  await page.waitForFunction(()=>document.querySelector('#photoHint').textContent.includes('780 × 1140'));
  const chip=page.locator('#photoColors button').first();
  const color=(await chip.getAttribute('title')).toLowerCase();
  await chip.click();
  assert.equal(await page.inputValue('#finish'),color);
  await page.selectOption('#paletteTarget','brand');
  await chip.click();
  assert.equal(await page.inputValue('#color'),color);
  const saving=page.waitForEvent('download');
  await page.click('#save');
  const json=await readFile(await(await saving).path(),'utf8');
  project=JSON.parse(json);
  assert.equal(project.photo.mode,'ending');
  assert.equal(json.includes('can-9x16'),false);
  assert.deepEqual(parseProject(project),project);
  await page.click('#photoRemove');
  assert.ok(await page.isHidden('#photoTools'));
  await page.click('#undo');
  assert.ok(await page.isVisible('#photoTools'));
  await page.click('[data-product="watch"]');
  assert.ok(await page.isHidden('#photoTools'));
  await page.reload();
  await page.setInputFiles('#file',{name:'saved.json',mimeType:'application/json',buffer:Buffer.from(json)});
  await page.waitForSelector('#photoTools');
  assert.equal(await page.getAttribute('#photoThumb','src'),project.photo.src);
  await page.selectOption('#photoMode','surface');
  await page.click('#export');
  await page.click('#submitExport');
  await page.waitForSelector('#exportStatus[data-state=complete]');
  assert.equal(await page.locator('#exportFiles a').count(),2);
  const exported=page.waitForEvent('download');
  await page.locator('#exportFiles a').filter({hasText:'HTML'}).click();
  await (await exported).saveAs(join(root,'ad.html'));
  await page.click('#closeExport');
  await page.setViewportSize({width:390,height:844});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
  await page.goto(pathToFileURL(join(root,'ad.html')).href+'?capture=1');
  const info=await page.evaluate(async()=>{
    await window.studioReady;
    const result=window.captureFrame({index:231,png:true});
    return [result.index,result.width,result.height,JSON.parse(document.getElementById('data').textContent).project.photo.mode];
  });
  assert.deepEqual(info,[231,1080,1920,'surface']);
  assert.deepEqual(errors,[]);
  console.log('사진 자르기 · 색상 적용 · 실행 취소 · 설정 복원 · 오프라인 HTML/PNG OK');
} finally {await browser.close();}

const samples=Object.keys(catalog).map(template);
const results=await withStudioPage(page=>page.evaluate(async({samples,surfaces,photo})=>{
  await studioTest.preparePhoto(photo);
  const canvas=document.querySelector('canvas');
  const results=[];
  for (const [i,p] of samples.entries()) {
    p.output.aspect=['9:16','4:5','1:1','16:9'][i%4];
    const id=p.product.id;
    const render=mode=>{
      const studio=studioTest.createStudio(canvas,mode?{...p,photo:{...photo,mode}}:p);
      try {
        studio.resize(324,576);
        const gl=studio.context.renderer.getContext();
        return [0,studio.heroFrame].map(index=>{
          studio.drawFrame(index);
          const pixels=new Uint8Array(canvas.width*canvas.height*4);
          gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
          return pixels;
        });
      } finally {studio.dispose();}
    };
    const plain=render();
    for(const mode of surfaces.includes(id)?['ending','surface']:['ending']){
      const changed=render(mode).map((frame,n)=>frame.reduce((sum,v,k)=>sum+(Math.abs(v-plain[n][k])>10),0));
      results.push({id,mode,changed});
    }
  }
  return results;
},{samples,surfaces:Object.keys(surfaces),photo:project.photo}));
assert.equal(results.length,14);
for (const result of results) {
  assert.ok(Math.max(...result.changed)>100,JSON.stringify(result));
  if (result.mode==='ending') assert.equal(result.changed[0],0,result.id);
}
console.log('10종 엔딩 · 4종 표면 픽셀 대조 OK');

project.output.formats=['html','png',...(process.argv.includes('--movie')?['mp4']:[])];
project.output.fps=24;
const queue=expandBatch([{project,line:1}]);
await runQueue(queue,renderJob(root),undefined,q=>checkpoint(root,q));
const restored=await restoreQueue(await readCheckpoint(root),root);
assert.equal(restored.jobs[0].status,'complete',JSON.stringify(queue.jobs[0].history));
assert.equal(restored.jobs[0].files.length,project.output.formats.length);
assert.deepEqual(restored.jobs[0].project.photo,project.photo);
console.log(root,'사진 포함 일괄 제작과 복원 OK',restored.jobs[0].files.map(f=>f.format));
