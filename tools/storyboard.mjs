import { readFileSync,writeFileSync,mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { build } from 'esbuild';
import { digest,writeReport } from './reference.mjs';
import { compileFilm } from '../src/direction/compile.js';
import { sampleFilm } from '../src/direction/sample.js';
import { styles,backgrounds } from '../src/direction/looks.js';
import { recipes,applyRecipe } from '../src/presets/recipes.js';
import { aspects,sizes,rates,durations } from '../src/project/profile.js';
import { catalog } from '../src/products/catalog.js';

import { makeStoryboard } from '../src/direction/storyboard.js';
export { makeStoryboard };

const dir='evidence/direction';
const fixture=id=> JSON.parse(readFileSync('fixtures/projects/'+id+'.json','utf8'));
const products=['can','cosmetic','mac-default'].map(fixture);

function checkTimelines() {
  const combinations=[];
  for (const aspect of aspects) for (const size of sizes) for (const fps of rates) for (const duration of durations) {
    const item={aspect,size,fps,duration,frames:duration*fps,ends:{}};
    for (const p of products) {
      const project=structuredClone(p);
      Object.assign(project.output,{aspect,size,fps});
      project.direction.duration=duration;
      const film=compileFilm(project);
      let cursor=0;
      const ends=[];
      for (const cut of film.cuts) {
        if (cut.startFrame!==cursor || !Number.isInteger(cut.endFrame) || cut.endFrame<=cursor) throw Error('잘못된 구간 '+cut.id);
        for (;cursor<cut.endFrame;cursor++) {
          const sample=sampleFilm(film,cursor);
          if (sample.name!==cut.id || !Number.isFinite(sample.dist) || sample.dist<4 || sample.dist>=320) throw Error('잘못된 카메라 '+cursor);
          if (cursor>=item.frames-fps && sample.title!==1) throw Error('제목 노출 부족');
        }
        ends.push(cursor);
      }
      if (cursor!==item.frames) throw Error('잘못된 시간표');
      item.ends[project.product.id]=ends;
    }
    combinations.push(item);
  }
  return combinations;
}

function save(name,image) {
  const bytes=Buffer.from(image.split(',')[1],'base64');
  const path=dir+'/'+name+'.jpg';
  writeFileSync(path,bytes);
  return {path,sha256:digest(bytes)};
}

async function playback(page,product,recipe,seconds) {
  await page.goto(pathToFileURL(resolve('dist/3D_shorts_V01.html')).href);
  await page.locator('#products [data-product="'+product+'"]').click();
  await page.locator('[data-recipe="'+recipe+'"]').click();
  const stats=await page.evaluate(seconds=>new Promise((resolve,reject)=>{
    const seek=document.querySelector('#seek'), play=document.querySelector('#run');
    const cuts=new Set();
    let last=-1,draws=0,largestGap=0;
    play.click();
    const request=performance.now();
    let started;
    function tick() {
      if (!started && play.dataset.playing!=='true') {
        if (performance.now()-request>15000) return reject(Error('음향 준비 시간 초과'));
        return requestAnimationFrame(tick);
      }
      started ??=performance.now();
      const ms=performance.now()-started;
      const frame=Number(seek.value);
      if (frame<last && last>Number(seek.max)*.88) {
        play.click();
        resolve({elapsedMs:Math.round(ms),draws,largestGap,cuts:[...cuts]});
        return;
      }
      if (ms>seconds*1000+5000) return reject(Error('재생 시간 초과'));
      if (frame!==last) {
        largestGap=Math.max(largestGap,frame-last);
        draws++;
        cuts.add(document.querySelector('#cuts [aria-pressed=true]').dataset.cut);
        last=frame;
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }),seconds);
  const expected=await page.locator('#cuts button').evaluateAll(nodes=>nodes.map(n=>n.dataset.cut));
  if (stats.cuts.join()!==expected.join() || Math.abs(stats.elapsedMs-seconds*1000)>1000) throw Error('실시간 재생 검토 필요 '+JSON.stringify(stats));
  return {product,recipe,seconds,...stats};
}

function pageFor(result) {
  const photo=(entry,label)=>'<a href="'+entry.path.split('/').at(-1)+'"><img src="'+entry.path.split('/').at(-1)+'" alt="'+label+'"></a>';
  return `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>3D Shorts · 연출 장면표</title>
<style>
body{font:16px/1.65 "Malgun Gothic",sans-serif;background:#101214;color:#e1e6ec;max-width:1380px;margin:4% auto;padding:0 4%}
h1{font-size:clamp(26px,4vw,44px)} a{color:#c2f88b} nav{display:flex;flex-wrap:wrap;gap:8px 20px} h2{margin-top:48px}
img{width:100%;height:auto;border-radius:12px;max-width:max-content} p{color:#a8b6c5} .note{color:#ffc98c}
</style><h1>3D Shorts · 연출 장면표</h1>
<p>상품 3종 × 레시피 3종 · 각 컷의 시작, 중간, 마지막 프레임입니다. 이미지를 누르면 원래 크기로 열립니다.</p>
<nav>${result.boards.map((b,i)=>'<a href="#b'+i+'">'+b.heading+'</a>').join('')}<a href="#look">조명과 배경</a><a href="#titles">한글 제목</a></nav>
${result.boards.map((b,i)=>'<section id="b'+i+'"><h2>'+b.heading+'</h2>'+b.issues.map(w=>'<p class="note">'+w.reason+'</p>').join('')+photo(b,b.heading)+'<p><a href="#">목록으로</a></p></section>').join('')}
<h2 id="look">검은 캔과 흰 문자 로고 · 스타일 3종 × 배경 3종</h2>${photo(result.styles,'스타일 9개')}
<h2 id="titles">긴 한글 제품명 · 화면비 4종</h2>${photo(result.titles,'제목 배치 4개')}
<p><a href="results.json">장면별 측정 결과</a> · <a href="profiles.json">규격별 컷 경계</a></p></html>`;
}

async function main() {
  mkdirSync(dir,{recursive:true});
  const combinations=checkTimelines();
  writeReport(dir+'/profiles.json',combinations);
  console.log('Timelines',combinations.length*products.length);
  const bundle=await build({entryPoints:['test/storyboard-browser.js'],bundle:true,format:'iife',globalName:'review',write:false});
  const browser=await chromium.launch({channel:process.env.BROWSER || 'chrome',headless:true});
  const result={browser:browser.version(),timelines:combinations.length*products.length,boards:[],playback:[]};
  const errors=[];
  try {
    const page=await browser.newPage({offline:true,viewport:{width:1280,height:840}});
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',msg=>{if (msg.type()==='error') errors.push(msg.text());});
    page.on('request',req=>{if (/^https?:/.test(req.url())) errors.push(req.url());});
    await page.addScriptTag({content:bundle.outputFiles[0].text});
    for (const p of products) for (const r of recipes) {
      const project=applyRecipe(p,r.id);
      const film=compileFilm(project);
      const rows=makeStoryboard(film,film.profile);
      const id=p.product.id;
      const heading=catalog[id].name+' · '+r.duration+'초 '+r.name;
      const {image,issues}=await page.evaluate(args=>review.storyboard(args),{project,rows,heading});
      if (issues.some(i=>i.path.startsWith('brand.'))) throw Error(heading+' 제목 배치 실패');
      result.boards.push({...save(id+'-'+r.id,image),heading,recipe:r.id,product:id,rows,issues});
      console.log(heading,rows.length,'cuts');
    }
    const matrix=async (projects,titles=false)=>page.evaluate(args=>review.matrix(args),{projects,titles});
    const looks=[];
    for (const [style,s] of Object.entries(styles)) for (const [background,b] of Object.entries(backgrounds)) {
      const project=fixture('can');
      project.product.options.color='#080808';
      project.brand.color='#ffffff';
      project.output.aspect='1:1';
      Object.assign(project.direction,{style,background});
      looks.push({project,caption:s.name+' · '+b});
    }
    result.styles=save('styles',await matrix(looks));
    const titles=aspects.map(aspect=>{
      const project=fixture('cosmetic');
      project.output.aspect=aspect;
      project.brand.productName='아침 이슬을 머금은 저자극 수분 진정 크림';
      project.brand.tagline='하루 종일 촉촉한 피부';
      return {project,caption:aspect};
    });
    result.titles=save('titles',await matrix(titles,true));
    for (const args of [['can','reveal',5],['cosmetic','demo',30]]) {
      const stats=await playback(page,...args);
      console.log('Playback',stats);
      result.playback.push(stats);
    }
    if (errors.length) throw Error(errors.join('\n'));
    writeReport(dir+'/results.json',result);
    writeFileSync(dir+'/index.html',pageFor(result));
  } finally { await browser.close(); }
}

if (import.meta.main) await main();
