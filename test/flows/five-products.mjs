import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mkdir,copyFile,writeFile } from 'node:fs/promises';
import { join,resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { aspects } from '../../src/project/profile.js';
import { parseProject } from '../../src/project/schema.js';
import { compileFilm } from '../../src/direction/compile.js';
import { sampleFilm } from '../../src/direction/sample.js';
import { hashFile,prepareExport } from '../../src/export/job.mjs';
import { runExport } from '../../src/export/run.mjs';

const ids=['macbook','phone','perfume','cosmetic','can'];
const fixture=id=>JSON.parse(readFileSync('fixtures/projects/'+(id==='macbook'?'mac-vertical':id)+'.json','utf8'));
const dir=resolve('dist/products');
export function checkCatalog(products,profiles) {
  return products.flatMap(id=>profiles.map(aspect=>{
    const p=fixture(id);
    p.output.aspect=aspect;
    assert.deepEqual(parseProject(p),p);
    const f=compileFilm(p);
    assert.equal(f.profile.frameCount,300);
    assert.deepEqual(f.issues,[]);
    assert.equal(f.titles[0].brand.productName,p.brand.productName);
    assert.equal(sampleFilm(f,0).title,0);
    assert.equal(sampleFilm(f,299).title,1);
    assert.ok(f.product.actions[f.cuts[1].action]);
    return {id,aspect,frame:f.heroFrame,title:p.brand.productName,width:f.profile.width,height:f.profile.height};
  }));
}

async function save(file,data) {
  const path=join(dir,file);
  await writeFile(path,Buffer.from(data.split(',')[1],'base64'));
  return {file,sha256:await hashFile(path)};
}

async function stills() {
  const source=await build({entryPoints:['test/products-browser.js'],bundle:true,format:'iife',
    globalName:'products',write:false,target:'es2022'});
  const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true});
  const errors=[],frames=[],details=[],images=[];
  try {
    const page=await browser.newPage({offline:true});
    page.on('console',msg=>{if (msg.type()==='error') errors.push(msg.text()); else if (msg.type()==='warning') console.warn(msg.text().slice(0,180));});
    page.on('pageerror',e=>errors.push(e.message));
    await page.addScriptTag({content:source.outputFiles[0].text});
    const projects=Object.fromEntries(ids.map(id=>[id,fixture(id)]));
    const variants=await page.evaluate(p=>products.details(p),projects);
    for (const [key,jpeg] of Object.entries(variants)) details.push(await save(key+'.jpg',jpeg));
    console.log('PASS reverse seek, finishes, fill, camera views, 360° and labels');
    for (const shot of checkCatalog(ids,aspects)) {
      const p=fixture(shot.id);
      p.output.aspect=shot.aspect;
      const {jpeg,margin}=await page.evaluate(p=>products.hero(p),p);
      const name=shot.id+'-'+shot.aspect.replace(':','x')+'.jpg';
      frames.push({shot,margin,...await save(name,jpeg)});
      images.push(jpeg);
    }
    details.push(await save('overview.jpg',await page.evaluate(data=>products.overview(data),images)));
    assert.deepEqual(errors,[]);
    console.log('PASS',frames.length,'hero frames, minimum margin',Math.min(...frames.map(f=>f.margin)));
    return {browser:browser.version(),frames,details};
  } finally {
    if (errors.length) console.error(errors.slice(0,2));
    await browser.close();
  }
}

async function renderMovies() {
  const movies=[];
  for (const id of ids) {
    const job=await prepareExport(fixture(id),dir,['mp4']);
    const result=await runExport(job);
    assert.equal(result.status,'complete',result.error);
    const [item]=result.files;
    const v=item.verification;
    assert.ok(v.ok && v.frames===300 && v.timestamps===300 && v.videoSeconds===5 && v.audioSeconds===5);
    const file=id+'.mp4';
    await copyFile(join(dir,item.path),join(dir,file));
    const sha256=await hashFile(join(dir,file));
    assert.equal(sha256,item.sha256);
    movies.push({id,file,sha256,bytes:item.bytes,seconds:v.videoSeconds,...v});
    console.log('PASS',id,v.frames,'frames',item.bytes,'bytes');
  }
  return movies;
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  await mkdir(dir,{recursive:true});
  const report=await stills();
  if (!process.argv.includes('--stills')) {
    report.movies=await renderMovies();
    await writeFile(join(dir,'results.json'),JSON.stringify(report,null,2)+'\n');
  }
}
