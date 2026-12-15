import assert from 'node:assert/strict';
import { mkdir,mkdtemp,readFile,writeFile,readdir } from 'node:fs/promises';
import { join,resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { prepareExport,hashFile } from '../../src/export/job.mjs';
import { runExport } from '../../src/export/run.mjs';
import { createExportSession,submitExport } from '../../tools/export-service.mjs';
import { startEditor } from '../../tools/start.mjs';
import { template } from './coverage.mjs';
import { save,qa } from './render.mjs';

export async function runFaultCases(root) {
  const p=template('can'),input=join(root,'보관할 설정.json');
  await writeFile(input,JSON.stringify(p),{flag:'wx'});
  const original=await hashFile(input);
  const keep=await runExport(await prepareExport(p,root,{name:'원본',formats:['html']}));
  assert.equal(keep.status,'complete');
  const file=keep.files[0];
  const cases={};
  for (const [type,code,match] of [['permission','EACCES',/권한/],['disk','ENOSPC',/공간/]]) {
    const job=await prepareExport(p,root,{formats:['html']});
    // Inject a failed temporary write without changing user permissions or filling a disk.
    job.scratch=async()=>{throw Object.assign(Error('write failure'),{code});};
    const r=await runExport(job);
    assert.equal(r.status,'failed');
    assert.match(r.error,match);
    assert.deepEqual(await readdir(job.directory),[]);
    cases[type]={ok:true,hint:r.error,simulated:true};
  }
  const session=createExportSession({root,tools:{checks:{browser:true,webgl2:true}}});
  const server=await startEditor({session,html:await readFile('dist/3D_shorts_V01.html')});
  const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true});
  let externalRequests=0;
  try {
    const page=await browser.newPage();
    await page.route('**/*',route=>{
      const url=new URL(route.request().url());
      if (url.origin===new URL(server.url).origin || !/^https?:$/.test(url.protocol)) return route.continue();
      externalRequests++;
      return route.abort();
    });
    await page.goto(server.url);
    await page.click('#export');
    await page.waitForFunction(()=>document.getElementById('availability').textContent.includes('FFmpeg'));
    assert.ok(await page.isDisabled('#fmtMp4') && !await page.isDisabled('#fmtHtml'));
    cases.tools={ok:true,hint:await page.textContent('#availability'),simulated:true};
    await page.click('#closeExport');
    await page.context().setOffline(true);
    const title=await page.inputValue('#productName');
    await page.setInputFiles('#file',{name:'손상.json',mimeType:'application/json',buffer:Buffer.from('{"seed":')});
    await page.locator('#errors').waitFor({timeout:8000});
    const hint=await page.textContent('#errors');
    assert.match(hint,/JSON/);
    assert.equal(await page.inputValue('#productName'),title);
    cases.json={ok:true,hint};
    await page.click('#recover');
    await page.evaluate(()=>{
      const canvas=document.getElementById('live');
      const ext=canvas.getContext('webgl2').getExtension('WEBGL_lose_context');
      window.restoreForTest=()=>ext.restoreContext();
      ext.loseContext();
    });
    await page.locator('#renderError').waitFor({timeout:6000});
    const message=await page.textContent('#renderError');
    await page.evaluate(()=>window.restoreForTest());
    await page.waitForFunction(()=>document.getElementById('renderError').hidden && !document.getElementById('run').disabled,null,{timeout:15000});
    assert.equal(await page.inputValue('#productName'),title);
    cases.webgl={ok:true,hint:message};
    await page.click('[data-product="phone"]');
    await page.click('#forward');
    const saving=page.waitForEvent('download');
    await page.click('#save');
    const reopened=JSON.parse(await readFile(await (await saving).path(),'utf8'));
    assert.equal(reopened.product.id,'phone');
    cases.network={ok:externalRequests===0,hint:'열어 둔 편집기에서 편집과 JSON 저장을 계속합니다. 서버가 종료되면 실행 파일로 다시 여세요.'};
    assert.equal(externalRequests,0);
  } finally {await browser.close();await server.close();}
  const actual=createExportSession({root});
  const local=await startEditor({session:actual,html:'<head></head>'});
  const handle=submitExport(actual,p,{formats:['mp4']});
  try {
    while (handle.busy && !(handle.progress.phase==='capture' && handle.progress.frames>2)) {
      await new Promise(r=>setTimeout(r,50));
    }
  } finally {await local.close();}
  assert.equal((await handle.done).status,'cancelled');
  const report={cases,externalRequests,closed:!handle.busy && !(await readdir(root,{recursive:true})).some(f=>f.includes('.work')),
    originalKept:original===await hashFile(input),completedKept:file.sha256===await hashFile(join(root,file.path))};
  assert.ok(report.closed && report.originalKept && report.completedKept);
  return report;
}

if (import.meta.main) {
  await mkdir('dist',{recursive:true});
  const report=await runFaultCases(resolve(await mkdtemp('dist/오류 검사 ')));
  await save(qa+'/recovery.json',report);
  console.log(report);
}
