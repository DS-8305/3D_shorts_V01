import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { copyFile,mkdir,mkdtemp,readFile,readdir,writeFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import { runExport } from '../../src/export/run.mjs';
import { pumpFrames,withCapture } from '../../src/export/capture.mjs';
import { savePoster } from '../../src/export/poster.mjs';
import { verifyArtifact } from '../../src/export/verify.mjs';
import { join,resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { hashFile,prepareExport } from '../../src/export/job.mjs';
import { buildPlayer } from '../../src/export/html.mjs';

const fixture=async id=>JSON.parse(await readFile('fixtures/projects/'+id+'.json','utf8'));
const checks=resolve('dist','내보내기 검사');
const browserOptions={channel:process.env.BROWSER || 'chrome',headless:true};

export async function offline(root) {
  const project=await fixture('can');
  project.brand.productName='유자 </script><b> 특가';
  const job=await prepareExport(project,root,{formats:['html'],name:'문구 검사'});
  const alone=await mkdtemp(join(root,'독립 실행 '));
  const path=join(alone,'광고 한 편.html');
  try {
    const file=await buildPlayer(job);
    await copyFile(join(root,file.path),path);
  } finally { await job.close(); }
  assert.equal((await readdir(alone)).length,1);
  const browser=await chromium.launch(browserOptions);
  const errors=[],network=[];
  try {
    const page=await browser.newPage({offline:true,viewport:{width:480,height:854}});
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',req=>{if (/^https?:/.test(req.url())) network.push(req.url());});
    await page.addInitScript(()=>{
      const connect=AudioNode.prototype.connect;
      AudioNode.prototype.connect=function(target,...rest) {
        if (target===this.context.destination) {
          const splitter=this.context.createChannelSplitter(2);
          connect.call(this,splitter);
          const meters=[0,1].map(i=>{
            const a=this.context.createAnalyser();
            splitter.connect(a,i);
            return a;
          });
          window.levels=()=>meters.map(m=>{
            const samples=new Float32Array(m.fftSize);
            m.getFloatTimeDomainData(samples);
            return Math.max(...samples.map(Math.abs));
          });
        }
        return connect.call(this,target,...rest);
      };
    });
    await page.goto(pathToFileURL(path).href);
    assert.equal(await page.title(),project.brand.productName);
    assert.equal(await page.textContent('#title'),project.brand.productName);
    assert.equal(await page.locator('b').count(),0);
    await page.click('#play');
    await page.waitForFunction(()=>window.levels?.().every(x=>x>.002));
    await page.waitForFunction(()=>document.getElementById('seek').valueAsNumber>5);
    await page.locator('#seek').fill('152');
    await page.waitForFunction(()=>document.getElementById('seek').valueAsNumber>152);
    await page.click('#mute');
    await page.waitForFunction(()=>window.levels().every(x=>x<.0001));
    await page.click('#mute');
    await page.waitForFunction(()=>window.levels().every(x=>x>.002));
    await page.click('#play');
    await page.locator('#seek').fill('299');
    await page.keyboard.press('ArrowLeft');
    assert.equal(await page.inputValue('#seek'),'298');
    await page.screenshot({path:join(root,'독립 화면.png')});
    assert.deepEqual(network,[]);
    assert.deepEqual(errors,[]);
    return {files:1,externalRequests:0,played:true,seek:true,stereo:true,literalTitle:true};
  } finally { await browser.close(); }
}

export async function checkFolder() {
  await mkdir(checks,{recursive:true});
  return mkdtemp(join(checks,'테스트 '));
}

const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
export async function keep(proof,root,file,name) {
  const path=join(proof,name);
  await copyFile(join(root,file.path),path,constants.COPYFILE_EXCL);
  const sha256=await hashFile(path);
  assert.equal(sha256,file.sha256);
  return {path:'evidence/export/'+name,sha256,width:file.width,height:file.height};
}

async function posters(root,project,expected) {
  const job=await prepareExport(project,root,['png']);
  try {
    const first=await savePoster(job,0),last=await savePoster(job,299);
    const hidden=await savePoster(job,{frame:299,title:'off'});
    const marked=await savePoster(job,{frame:299,guides:true});
    const repeated=await savePoster(job,expected.frame);
    for (const item of job.results) {
      const v=await verifyArtifact(join(root,item.path),job.profile,'png');
      assert.ok(v.ok,JSON.stringify(v));
    }
    assert.equal(first.titleOpacity,0);
    assert.equal(last.titleOpacity,1);
    assert.equal(hidden.titleOpacity,0);
    assert.notEqual(hidden.sha256,last.sha256);
    assert.notEqual(marked.sha256,last.sha256);
    assert.equal(repeated.sha256,expected.sha256);
    return {frames:[expected.frame,first.frame,last.frame],titleSwitch:true,guideSwitch:true,repeatedFrameEqual:true,
      hashes:job.results.map(f=>({frame:f.frame,title:f.title,guides:f.guides,sha256:f.sha256}))};
  } finally { await job.close(); }
}

async function checkMedia() {
  const root=await checkFolder();
  const proof=join(root,'proof');
  await mkdir(proof);
  console.log(root);
  const report={offline:await offline(root),movies:[],files:[]};
  console.log('PASS offline single HTML');
  const can=await fixture('can'),cream=await fixture('editor-example');
  cream.output.aspect='4:5';
  for (const [name,project] of [['can',can],['cream',cream]]) {
    const job=await prepareExport(project,root);
    const order=[],phases=new Set();
    let active=0,max=0;
    const source=(draft,sink,signal)=>withCapture(draft,async get=>{
      const sample=hash((await get(90)).bytes);
      const stats=await pumpFrames(job.profile,get,async frame=>{
        max=Math.max(max,++active);
        order.push(frame.index);
        if (frame.index===90) assert.equal(hash(frame.bytes),sample);
        if (frame.index%20===0) await new Promise(r=>setTimeout(r,8));
        await sink(frame);
        active--;
      },signal);
      assert.equal(hash((await get(90)).bytes),sample);
      return stats;
    },signal);
    const result=await runExport(job,e=>phases.add(e.phase),undefined,{source});
    assert.equal(result.status,'complete',result.error);
    assert.deepEqual(order,Array.from({length:300},(_,i)=>i));
    assert.equal(max,1);
    assert.deepEqual([...phases],['prepare','poster','capture','encode','verify','complete']);
    const video=result.files.find(f=>f.format==='mp4');
    report.movies.push({product:project.product.id,...video.verification});
    console.log('PASS',name,video.verification);
    for (const file of result.files) report.files.push(await keep(proof,root,file,name+'.'+file.format));
    if (name==='can') {
      report.capture={frameOrderHash:hash(JSON.stringify(order)),inFlight:max,repeatedFrameEqual:true};
      report.posters=await posters(root,project,result.files.find(f=>f.format==='png'));
      console.log('PASS first, last, title, guide and repeated poster');
    }
  }
  await writeFile(join(proof,'results.json'),JSON.stringify(report,null,2)+'\n');
  console.log('PASS media exports',proof);
}
if (import.meta.main) await checkMedia();
