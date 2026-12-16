import assert from 'node:assert/strict';
import { readFile,mkdtemp } from 'node:fs/promises';
import { join,resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { startEditor } from '../../tools/start.mjs';
import { createExportSession } from '../../tools/export-service.mjs';

const root=await mkdtemp(resolve('dist/story-tests-'));
console.log(root);
const html=resolve('dist/3D_shorts_V01.html');
const service=createExportSession({root});
const editor=await startEditor({html:await readFile(html),session:service});
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true});
const errors=[];
const pictures=['can-9x16','can-motion','can-4x5'].map(id=>'evidence/products/ten/'+id+'.jpg');
try {
  const page=await browser.newPage({viewport:{width:1380,height:970}});
  page.setDefaultTimeout(15000);
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.message);});
  page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(editor.url))errors.push(r.url());});
  const click=id=>page.click('#'+id);
  const save=async()=>{
    const saving=page.waitForEvent('download');
    await click('save');
    return JSON.parse(await readFile(await(await saving).path(),'utf8'));
  };
  const ready=()=>page.waitForSelector('#storyApply:enabled',{timeout:90000});
  await page.goto(editor.url);
  await click('quickStory');
  const longPage=await page.evaluate(()=>{
    const c=Object.assign(document.createElement('canvas'),{width:850,height:4550});
    const g=c.getContext('2d');
    g.fillStyle='white';g.fillRect(0,0,c.width,c.height);
    g.fillStyle='black';g.font='bold 72px "Segoe UI"';
    g.fillText('MORU',70,150);
    g.fillText('YUZU',70,2300);
    g.fillText('SPARKLING',70,4400);
    return c.toDataURL().split(',')[1];
  });
  await page.setInputFiles('#storyPage',{name:'details.png',mimeType:'image/png',buffer:Buffer.from(longPage,'base64')});
  await page.waitForFunction(()=>!document.getElementById('storyFields').disabled,null,{timeout:90000});
  const scanned=await page.inputValue('#storyText');
  console.log('Detail page',scanned||await page.textContent('#storyStatus'));
  if(scanned){
    assert.match(scanned,/MORU/i);
    assert.match(scanned,/SPARKLING/i);
  } else {
    assert.match(await page.textContent('#storyStatus'),/글자/);
  }
  assert.equal(await page.locator('#storyStrip button').count(),0);
  await page.fill('#storyText','');
  await page.setInputFiles('#storyFiles',pictures);
  await ready();
  assert.equal(await page.locator('#storyStrip button').count(),3);
  assert.equal(await page.inputValue('#storySpeed'),'120');
  console.log(await page.textContent('#storyOcr'),await page.inputValue('#storyModel'),await page.inputValue('#storyName'));
  if((await page.inputValue('#storyText')).includes('스파클링')){
    assert.equal(await page.inputValue('#storyModel'),'can');
  } else {
    await page.fill('#storyText','MORU\n유자 스파클링\nYUZU');
    await click('storySuggest');
  }
  assert.equal(await page.textContent('#storyInfo'),'배경 제거');
  await page.locator('#storyDialog').screenshot({path:join(root,'desktop.png')});
  await page.fill('#storyCaption','첫 사진');
  await click('storyRight');
  assert.equal(await page.inputValue('#storyCaption'),'첫 사진');
  await click('storyLeft');
  await page.locator('#storyStrip button').nth(1).click();
  await page.selectOption('#storyMask','original');
  await click('storyCrop');
  const rect=await page.locator('#storyRegion').boundingBox();
  const point=(x,y)=>page.mouse.move(rect.x+x*rect.width,rect.y+y*rect.height);
  await point(.15,.12);
  await page.mouse.down();
  await point(.55,.63);
  await page.mouse.up();
  assert.ok(await page.isHidden('#storyRegion'));
  await click('storyDelete');
  await page.fill('#storyText','MORU\n유자 스파클링\nYUZU\n330 ml\n할인 쿠폰 SECRET123');
  await click('storySuggest');
  const first=await page.inputValue('#storyTag');
  await click('storyVariant');
  assert.notEqual(await page.inputValue('#storyTag'),first);
  await click('storyApply');
  if(await page.isVisible('#storyDialog')) console.log(await page.textContent('#storyStatus'));
  await page.waitForSelector('#storyRemove');
  assert.equal(await page.getAttribute('#seek','max'),'2399');
  assert.equal(await page.inputValue('#fps'),'120');
  assert.ok(await page.isHidden('#renderError'));
  const project=await save();
  assert.equal(project.story.items.length,2);
  assert.equal(project.story.items[0].caption,'첫 사진');
  assert.ok(!JSON.stringify(project).includes('SECRET123'));
  await click('storyRemove');
  assert.ok(await page.isHidden('#storyRemove'));
  await click('undo');
  assert.deepEqual(await save(),project);
  await click('new');
  await page.setInputFiles('#file',{name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(project))});
  await page.waitForSelector('#storyRemove');
  assert.deepEqual(await save(),project);
  console.log('PASS crop, reorder, copy, project reload and undo');
  await click('quickStory');
  await page.selectOption('#storyModel','');
  await page.selectOption('#storySpeed','24');
  await click('storyMovie');
  await page.waitForFunction(()=>{
    const s=document.getElementById('exportStatus');
    if(s.dataset.state==='failed') throw Error(s.textContent);
    return s.dataset.state==='complete';
  },null,{timeout:240000});
  const result=await service.current.done;
  assert.deepEqual(result.files.map(r=>r.format),['mp4']);
  console.log('PASS direct MP4, photos only',result.files[0].path);
  await page.context().setOffline(true);
  await page.goto(pathToFileURL(html).href);
  await page.setInputFiles('#photoInput',pictures.slice(0,2));
  await ready();
  assert.ok(await page.isHidden('#storyMovie'));
  await page.fill('#storyText','AURA\n오 드 퍼퓸\n50ml');
  await click('storySuggest');
  assert.equal(await page.inputValue('#storyModel'),'perfume');
  for(const width of [390,320]){
    await page.setViewportSize({width,height:790});
    const bounds=await page.locator('#storyDialog').evaluate(e=>[e.clientWidth,e.scrollWidth]);
    assert.ok(bounds[1]<=bounds[0]+1,'horizontal overflow '+bounds);
  }
  await page.setInputFiles('#storyFiles',[...pictures,...pictures]);
  assert.match(await page.textContent('#storyStatus'),/6장/);
  await page.setInputFiles('#storyFiles',[...pictures,pictures[0]]);
  await ready();
  assert.equal(await page.locator('#storyStrip button').count(),6);
  await page.selectOption('#storyModel','perfume');
  await click('storyApply');
  await page.waitForSelector('#storyRemove');
  const six=await save();
  assert.equal(six.product.id,'perfume');
  assert.equal(six.story.items.length,6);
  assert.ok(await page.isHidden('#renderError'));
  await click('export');
  await page.locator('#fmtHtml').check();
  await page.locator('#fmtPng').uncheck();
  await click('submitExport');
  await page.waitForFunction(()=>document.getElementById('exportStatus').dataset.state==='complete');
  const download=page.waitForEvent('download');
  await page.locator('#exportFiles a').filter({hasText:'HTML'}).click();
  const player=join(root,'six.html');
  await (await download).saveAs(player);
  await page.goto(pathToFileURL(player).href+'?capture=1');
  await page.evaluate(async()=>{
    await window.studioReady;
    for(const index of [0,370,760,1060,1650,1900,2399]) window.captureFrame({index});
  });
  console.log('PASS six-image player rendered offline');
  assert.deepEqual(errors,[]);
  console.log('PASS standalone, 320/390px, photo limit, pasted detail text and perfume');
} finally {
  await browser.close();
  await editor.close();
}
