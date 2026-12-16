import { build } from 'esbuild';
import { chromium } from 'playwright-core';

export async function withStudioPage(task,channel=process.env.BROWSER||'chrome') {
  const {outputFiles}=await build({
    stdin:{contents:"export { createStudio } from './src/engine/studio.js'; export { preparePhoto } from './src/brand/photo-image.js'; export { compileFilm } from './src/direction/compile.js';",
      resolveDir:process.cwd()},
    bundle:true,write:false,target:'es2022',format:'iife',globalName:'studioTest',
  });
  const browser=await chromium.launch({channel,headless:true});
  try {
    const page=await browser.newPage({offline:true,viewport:{width:960,height:600}});
    const failures=[];
    page.on('pageerror',e=>failures.push(e.message));
    page.on('console',e=>{if (e.type()==='error') failures.push(e.text());});
    await page.setContent('<canvas style="width:360px;height:640px"></canvas>');
    await page.addScriptTag({content:outputFiles[0].text});
    const result=await task(page,browser);
    if (failures.length) throw Error(failures.join(' '));
    return result;
  } finally {await browser.close();}
}
