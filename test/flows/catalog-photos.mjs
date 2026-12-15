import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright-core';
import {build} from 'esbuild';
import {hashFile} from '../../src/export/job.mjs';
import {out} from './catalog-media.mjs';
import {reviewTemplates} from './catalog-projects.mjs';
import {pathToFileURL} from 'node:url';

export async function photograph(only) {
  await mkdir(out,{recursive:true});
  const code=await build({entryPoints:['test/catalog-browser.js'],bundle:true,write:false,
    target:'es2022',format:'iife',globalName:'proof'});
  const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true});
  const errors=[],photos=[],sheets=[];
  try {
    const page=await browser.newPage({offline:true});
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',msg=>{if (msg.type()==='error') errors.push(msg.text());});
    await page.addScriptTag({content:code.outputFiles[0].text});
    for (const project of reviewTemplates()) {
      const id=project.product.id;
      if (only && only!==id) continue;
      const records=await page.evaluate(p=>proof.inspect(p),project);
      assert.deepEqual(errors,[]);
      for (const {name,data,...metrics} of records) {
        const file=name+'.jpg',dest=join(out,file);
        await writeFile(dest,Buffer.from(data.split(',')[1],'base64'));
        const record={id,file,sha256:await hashFile(dest),...metrics};
        (metrics.aspect?photos:sheets).push(record);
      }
      console.log('PASS',id,records.length,'images');
    }
    const result={photos,sheets,browser:browser.version()};
    await writeFile(join(out,(only||'photos')+'.json'),JSON.stringify(result,null,2)+'\n');
    return result;
  } finally {
    if (errors.length) console.error(errors.slice(0,2));
    await browser.close();
  }
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) await photograph(process.argv[2]);
