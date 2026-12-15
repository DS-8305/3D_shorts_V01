import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { copyFile,mkdir,readFile,readdir } from 'node:fs/promises';
import { resolve,join,relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { hashFile } from '../../src/export/job.mjs';
import { resolveProfile } from '../../src/project/profile.js';
import { verifyArtifact } from '../../src/export/verify.mjs';
import { json,qa,save } from '../matrix/render.mjs';

// Exercise the actual Windows entry point, directing its URL to the test
// browser. The same Q + Enter shutdown path is used for both.
export async function withLauncher(folder,action) {
  const child=spawn(process.env.ComSpec||'cmd.exe',['/d','/c','start-studio.bat'],
    {cwd:folder,env:{...process.env,STUDIO_NO_OPEN:'1',PORT:'0'},windowsHide:true});
  const done=once(child,'exit');
  let output='';
  child.stderr.on('data',chunk=>{output+=chunk;});
  const url=await new Promise((ok,fail)=>{
    child.stdout.on('data',chunk=>{
      output+=chunk;
      const address=output.match(/http:\/\/127\.0\.0\.1:\d+\//);
      if (address) ok(address[0]);
    });
    done.then(()=>fail(Error(output)),fail);
  });
  try {return await action(url);}
  finally {
    child.stdin.end('q\r\n');
    const [code]=await done;
    assert.equal(code,0,output);
    await assert.rejects(fetch(url));
  }
}

async function testSheet(page,folder) {
  await page.goto(pathToFileURL(join(folder,'evidence/qa/review.html')).href);
  assert.equal(await page.locator('#products button').count(),10);
  await page.locator('summary').click();
  assert.ok(await page.locator('#reference img').evaluateAll(images=>images.length===4 && images.every(i=>i.naturalWidth===1920)));
  await page.locator('summary').click();
  await page.locator('#rows button').first().click();
  await page.waitForFunction(()=>document.querySelector('video').currentTime>0);
  await page.fill('#reviewer','자동화 실험');
  await page.locator('#rows select').first().selectOption('수정 필요');
  const event=page.waitForEvent('download');
  await page.click('#save');
  const path=await (await event).path();
  await page.reload();
  await page.setInputFiles('#file',path);
  await page.waitForFunction(()=>document.querySelector('#count').textContent.startsWith('1 /'));
  const record=await json(path);
  assert.equal(record.items.filter(r=>r.verdict==='수정 필요').length,1);
  assert.equal(record.items.filter(r=>r.verdict==='통과').length,0);
}

export async function firstAd(folder,output,channel=process.env.BROWSER||'chrome') {
  const started=performance.now();
  const example=await json(join(folder,'examples/first-ad.json'));
  const result=await withLauncher(folder,async address=>{
    const browser=await chromium.launch({channel,headless:true});
    try {
      const page=await browser.newPage({viewport:{width:1440,height:990},acceptDownloads:true});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.goto(address);
      const click=id=>page.click('#'+id);
      await page.click('[data-product="perfume"]');
      await click('new');
      for (const id of ['name','productName','wordmark','tagline']) await page.fill('#'+id,example.brand[id]);
      await page.selectOption('#fps','30');
      await click('run');
      await page.waitForFunction(()=>document.getElementById('run').dataset.playing==='true' && document.getElementById('seek').valueAsNumber>8);
      await click('run');
      await page.locator('[data-cut="hero"]').click();
      const saving=page.waitForEvent('download');
      await click('save');
      const saved=await (await saving).path();
      assert.deepEqual(await json(saved),example);
      await page.screenshot({path:join(output,'first-ad.jpg'),quality:90});
      await click('export');
      await page.waitForFunction(()=>!document.getElementById('submitExport').disabled);
      await page.uncheck('#fmtHtml');
      await page.uncheck('#fmtPng');
      await page.check('#fmtMp4');
      await page.fill('#exportFolder','첫 광고');
      await click('submitExport');
      await page.waitForFunction(()=>{
        const s=document.getElementById('exportStatus');
        if (s.dataset.state==='failed') throw Error(s.textContent);
        return s.dataset.state==='complete';
      },null,{timeout:180000});
      const location=(await page.textContent('#exportStatus')).split('\n').at(-1);
      assert.ok(!relative(join(folder,'exports','첫 광고'),location).startsWith('..'));
      const video=join(location,(await readdir(location)).find(f=>f.endsWith('.mp4')));
      const probe=await verifyArtifact(video,resolveProfile(example.output,5),'mp4');
      assert.ok(probe.ok);
      await copyFile(video,join(output,'first-ad.mp4'));
      await click('closeExport');
      await page.reload();
      await page.setInputFiles('#file',saved);
      await page.waitForFunction(title=>document.getElementById('productName').value===title,example.brand.productName);
      await page.fill('#tagline','다시 편집하는 장면');
      const editing=page.waitForEvent('download');
      await click('save');
      const next=await json(await (await editing).path());
      assert.equal(next.brand.tagline,'다시 편집하는 장면');
      assert.deepEqual(next.direction.overrides,[]);
      const seconds=Math.round((performance.now()-started)/100)/10;
      await testSheet(page,folder);
      assert.deepEqual(errors,[]);
      return {channel,version:browser.version(),saved:true,reopened:true,seconds,
        sha256:await hashFile(video),frames:probe.frames,reviewForm:true};
    } finally {await browser.close();}
  });
  return {...result,status:'자체 점검',reviewer:null,launcher:'start-studio.bat',shutdown:true};
}

if (import.meta.main) {
  const publish=process.argv.includes('--publish');
  const output=resolve(publish?qa:'dist/first-ad');
  await mkdir(output,{recursive:true});
  const result=await firstAd(resolve('.'),output);
  await save(join(output,'first-ad.json'),result);
  console.log(result);
}
