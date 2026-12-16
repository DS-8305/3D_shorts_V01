import { readFile, mkdtemp } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { startEditor } from '../../tools/start.mjs';
import { createExportSession } from '../../tools/export-service.mjs';

const session=createExportSession({root:await mkdtemp(join(tmpdir(),'qa-studio-'))});
const server=await startEditor({session,html:await readFile('dist/3D_shorts_V01.html')});
let browser;
try {
  browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:960}});
  page.setDefaultTimeout(15000);
  await page.goto(pathToFileURL(resolve('evidence/qa/review.html')).href);
  async function save(who,n) {
    await page.fill('#reviewer',who);
    await page.locator('#rows select').nth(n).selectOption({index:1});
    const saved=page.waitForEvent('download');
    await page.click('#save');
    return readFile(await (await saved).path());
  }
  const first=await save('QA-A',0);
  await page.reload();
  await page.setInputFiles('#file',{name:'review.json',mimeType:'application/json',buffer:first});
  await page.waitForFunction(()=>document.querySelector('#reviewer').value==='QA-A');
  const second=JSON.parse(await save('QA-B',1));
  assert.deepEqual(second.items.slice(0,3).map(r=>r.reviewer),['QA-A','QA-B',null]);
  console.log('검수자 보존 OK');
  await page.goto(server.url);
  const copy='첫 줄\n두 줄\n세 줄\n네 줄';
  await page.fill('#tagline',copy);
  await page.waitForFunction(()=>document.querySelector('#errors').textContent.includes('문구'));
  assert.ok(await page.isDisabled('#export'));
  await page.fill('#tagline','다시 한 줄');
  await page.click('#batch');
  for (const tagline of [copy,'매일'.repeat(150),'정상']) {
    const response=page.waitForResponse(r=>r.url().endsWith('/api/batch/preview'));
    await page.setInputFiles('#batchFile',{name:'rows.json',mimeType:'application/json',
      buffer:Buffer.from(JSON.stringify([{product:'can',tagline}]))});
    await response;
    await page.waitForFunction(()=>!document.querySelector('#batchPreview').hidden);
    assert.equal(await page.isEnabled('#startBatch'),tagline==='정상');
  }
  console.log('단건 및 일괄 문구 검사 OK');
} finally {
  await browser?.close();
  await server.close();
}
