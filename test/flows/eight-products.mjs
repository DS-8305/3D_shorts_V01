import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mkdir,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
import {build} from 'esbuild';
import {compileFilm} from '../../src/direction/compile.js';
import {sampleFilm} from '../../src/direction/sample.js';
import {soundEvents} from '../../src/audio/events.js';
import {renderWearables,out} from './wearable-media.mjs';
import {verifyWearables} from './wearable-verify.mjs';
import {hashFile} from '../../src/export/job.mjs';

const ids=['smartwatch','earbuds','watch'];
const all=['can','cosmetic','macbook','phone','perfume',...ids];
const fixture=id=>JSON.parse(readFileSync('fixtures/projects/'+(id==='macbook'?'mac-vertical':id)+'.json','utf8'));

export function checkArticulation(products,frames) {
  return products.map(id=>{
    const film=compileFilm(fixture(id));
    assert.deepEqual(film.issues,[]);
    const pick=frame=>{
      const p=sampleFilm(film,frame);
      const keys=['frame','name','cover','left','right','glow','crown','t'];
      // JSON writes -0 as 0. Keep the saved pose comparable to a fresh sample.
      return Object.fromEntries(keys.filter(k=>p[k]!==undefined).map(k=>[k,Object.is(p[k],-0)?0:p[k]]));
    };
    const poses=frames.map(pick);
    assert.deepEqual(poses,[...frames].reverse().map(pick).reverse());
    return {id,poses,events:soundEvents(film)};
  });
}

async function stills() {
  const source=await build({entryPoints:['test/wearables-browser.js'],bundle:true,write:false,
    target:'es2022',format:'iife',globalName:'wearables'});
  const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true});
  const errors=[];
  try {
    const page=await browser.newPage({offline:true});
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',msg=>{if (msg.type()==='error') errors.push(msg.text());});
    await page.addScriptTag({content:source.outputFiles[0].text});
    const projects=Object.fromEntries(all.map(id=>[id,fixture(id)]));
    const {images:data,...report}=await page.evaluate(p=>wearables.run(p),projects);
    const images=[];
    for (const [key,src] of Object.entries(data)) {
      const file=key+'.jpg',dest=join(out,file);
      await writeFile(dest,Buffer.from(src.split(',')[1],'base64'));
      images.push({file,sha256:await hashFile(dest)});
    }
    assert.deepEqual(errors,[]);
    console.log('PASS',report.resources.length,'product opens, minimum gap',Math.min(...report.hinge),'cm',report.margins);
    return {...report,browser:browser.version(),images,motion:checkArticulation(ids,[0,90,150,299])};
  } finally {
    if (errors.length) console.error(errors.slice(0,2));
    await browser.close();
  }
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  await mkdir(out,{recursive:true});
  const report=await stills();
  await writeFile(join(out,'stills.json'),JSON.stringify(report,null,2)+'\n');
  if (!process.argv.includes('--stills')) {
    const checkedIn=process.argv.includes('--checked-in');
    if (!checkedIn && !process.argv.includes('--verify')) await renderWearables();
    const {movies,images}=await verifyWearables(checkedIn?resolve('evidence/products'):out);
    report.movies=movies;
    report.images.push(...images);
    await writeFile(join(out,'eight.json'),JSON.stringify(report,null,2)+'\n');
  }
}
