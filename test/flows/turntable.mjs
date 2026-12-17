import assert from 'node:assert/strict';
import { mkdtemp,readFile,writeFile } from 'node:fs/promises';
import { join,resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { startEditor } from '../../tools/start.mjs';
import { createExportSession } from '../../tools/export-service.mjs';
import { playerBytes } from '../../src/export/html.mjs';
import { validSolid } from '../../src/brand/solid.js';
import { compileFilm } from '../../src/direction/compile.js';

const root=await mkdtemp(resolve('dist/turntable-'));
const file=resolve('dist/3D_shorts_V01.html');
const ai=process.argv.includes('--ai');
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true});
let server;
console.log(root);
try {
  const page=await browser.newPage({offline:!ai,viewport:{width:1440,height:1000}});
  const errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{
    if(/^https?:/.test(r.url()) && !r.url().startsWith(server?.url??'local:')) errors.push(r.url().slice(0,120));
    if(r.url().endsWith('/api/reconstruct')) requests.push(r.url());
  });
  page.setDefaultTimeout(30000);
  const click=id=>page.click('#'+id);
  const save=async()=>{
    const pending=page.waitForEvent('download');
    await click('save');
    return JSON.parse(await readFile(await(await pending).path(),'utf8'));
  };
  const open=async path=>{
    await page.setInputFiles('#file',path);
    await page.waitForSelector('#storyRemove');
  };
  if(ai) {
    server=await startEditor({html:await readFile(file),session:createExportSession({root})});
    await page.goto(server.url);
    await open('examples/relief.json');
    await click('quickStory');
    await page.check('#storySpin');
    await click('storyApply');
    await page.waitForSelector('#spinPanel',{timeout:190000});
    assert.equal(requests.length,1);
  } else {
    await page.goto(pathToFileURL(file).href);
    await open('examples/turntable.json');
  }
  const project=await save();
  assert.ok(validSolid(project.story.relief.solid));
  const path=join(root,'turntable.json');
  await writeFile(path,JSON.stringify(project,null,2)+'\n');
  await page.context().setOffline(true);
  await page.goto(pathToFileURL(file).href);
  await open(path);
  await page.waitForSelector('#spinPanel');
  assert.deepEqual(await save(),project);
  for(const width of [320,390,1440]){
    await page.setViewportSize({width,height:960});
    assert.ok(await page.locator('#spinPanel').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  }
  for(const [i,deg] of [0,90,180,270,360].entries()){
    await page.locator('#spinPanel button').nth(i).click();
    assert.equal(+await page.inputValue('#yaw'),deg);
    assert.equal(await page.locator('#spinAngle').textContent(),deg+'°');
  }
  await page.locator('#spinSeek').fill('180');
  assert.equal(+await page.inputValue('#yaw'),180);
  await page.screenshot({path:join(root,'controls.png')});
  await click('quickStory');
  assert.ok(await page.isChecked('#storySpin'));
  await click('storyApply');
  await page.waitForSelector('#storyDialog',{state:'hidden'});
  assert.equal((await save()).story.relief.solid,project.story.relief.solid);
  assert.equal(requests.length,Number(ai));
  assert.ok(await page.isHidden('#renderError'));
  await click('quickStory');
  await page.uncheck('#storySpin');
  await click('storyApply');
  await page.waitForSelector('#spinPanel',{state:'hidden'});
  assert.ok(!(await save()).story.relief.solid);
  assert.equal(await page.getAttribute('#yaw','max'),'24');
  await open(path);
  await click('quickStory');
  await click('storyRetouch');
  await click('touchOutline');
  const rect=await page.locator('#touchCanvas').boundingBox();
  const point=(u,v)=>page.mouse.click(rect.x+rect.width*u,rect.y+rect.height*v);
  await point(.1,.18);await point(.9,.18);
  assert.ok(await page.isDisabled('#touchApply'));
  await point(.9,.82);await click('touchUndo');
  assert.ok(await page.isDisabled('#touchApply'));
  await point(.9,.82);await point(.1,.82);await click('touchApply');
  await page.waitForFunction(()=>document.getElementById('storyInfo').textContent.includes('직접'));
  assert.ok(await page.isDisabled('#storySpin'));
  assert.ok(!await page.isChecked('#storySpin'));
  await click('storyApply');
  await page.waitForSelector('#spinPanel',{state:'hidden'});
  assert.ok(!(await save()).story.relief.solid);

  const standalone=join(root,'player.html');
  await writeFile(standalone,await playerBytes({project}));
  const cut=compileFilm(project).cuts.find(c=>c.id==='action');
  await page.goto(pathToFileURL(standalone).href);
  await page.waitForSelector('#turnAngle');
  await page.locator('#turnAngle').fill('180');
  assert.equal(await page.textContent('#turnValue'),'180°');
  const screen=await page.locator('#screen').boundingBox();
  await page.mouse.move(screen.width/2,screen.height/2);
  await page.mouse.down();
  await page.mouse.move(screen.width/2+screen.height*9/64,screen.height/2,{steps:5});
  await page.mouse.up();
  assert.equal(await page.textContent('#turnValue'),'270°');
  assert.equal(await page.getAttribute('#play','aria-label'),'재생');
  await page.goto(pathToFileURL(standalone).href+'?capture=1');
  const result=await page.evaluate(async frames=>{
    await window.studioReady;
    const hashes=[];
    for(const index of frames) {
      window.captureFrame({index});
      const c=document.getElementById('screen');
      const bytes=new TextEncoder().encode(c.toDataURL('image/png'));
      hashes.push(Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).join('-'));
    }
    return {repeat:hashes[0]===hashes.at(-1),distinct:new Set(hashes).size};
  },cut.keys.map(k=>k.frame));
  assert.ok(result.repeat && result.distinct===4);
  assert.deepEqual(errors,[]);
  console.log('PASS 360° editor, slider, offline reuse, disable, standalone drag, four distinct views, identical 0°/360° frames',result);
} finally { await browser.close();await server?.close(); }
