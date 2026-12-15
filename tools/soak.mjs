import assert from 'node:assert/strict';
import { mkdir,mkdtemp,readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { withStudioPage } from '../test/matrix/studio-page.mjs';
import { template } from '../test/matrix/coverage.mjs';
import { save,qa } from '../test/matrix/render.mjs';
import { catalog } from '../src/products/catalog.js';
import { createExportSession,submitExport } from './export-service.mjs';
import { hashFile } from '../src/export/job.mjs';

const median=values=>[...values].sort((a,b)=>a-b)[Math.floor(values.length/2)];
const alive=pid=>{try {process.kill(pid,0);return true;} catch(e) {return e.code!=='ESRCH';}};
const children=()=>process.getActiveResourcesInfo().filter(k=>k==='ProcessWrap').length;

async function preview(page,browser,cycles) {
  const session=await page.context().newCDPSession(page);
  const host=await browser.newBrowserCDPSession();
  const info=()=>host.send('SystemInfo.getProcessInfo');
  const measure=async()=>{
    await session.send('HeapProfiler.collectGarbage');
    const heap=await session.send('Runtime.getHeapUsage');
    return heap.usedSize+(heap.backingStorageSize||0);
  };
  const startBytes=await measure();
  const initial=(await info()).processInfo;
  const transitions=[];
  async function switchTo(id) {
    const r=await page.evaluate(project=>{
      const canvas=document.querySelector('canvas');
      const start=performance.now();
      const s=studioTest.createStudio(canvas,project);
      const renderer=s.context.renderer;
      const gl=renderer.getContext();
      const memory=()=>({...renderer.info.memory,programs:renderer.info.programs.length});
      const draw=i=>{
        const t=performance.now();
        s.drawFrame(i);
        gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
        if (gl.isContextLost() || gl.getError()!==gl.NO_ERROR) throw Error('WebGL preview');
        return performance.now()-t;
      };
      draw(0);
      const firstMs=Math.round(performance.now()-start);
      const frames=Array.from({length:16},(_,i)=>draw(Math.floor((i+1)*(s.profile.frameCount-1)/16)));
      const live=memory();
      s.dispose();
      return {firstMs,live,disposed:memory(),frames};
    },template(id));
    const {frames,...fields}=r;
    return {id,...fields,medianMs:Number(median(frames).toFixed(2)),maxMs:Number(Math.max(...frames).toFixed(2)),
      bytes:await measure(),processes:(await info()).processInfo.length};
  }
  const cold=await switchTo('car');
  for (let repeat=0;repeat<cycles;repeat++) {
    for (const id of Object.keys(catalog)) {
      const row=await switchTo(id);
      transitions.push(row);
      console.log(repeat,id,row.medianMs,row.bytes,Object.values(row.disposed).join('/'));
    }
  }
  const afterBytes=await measure();
  const final=(await info()).processInfo;
  const retained=final.filter(p=>['browser','GPU','renderer'].includes(p.type)).map(p=>p.id);
  assert.ok(retained.length);
  return {startBytes,cold,transitions,afterBytes,retained,browser:browser.version(),
    initialProcesses:initial.length,finalProcesses:final.length,
    medianMs:median(transitions.map(r=>r.medianMs)),
    peakBytes:Math.max(startBytes,cold.bytes,afterBytes,...transitions.map(r=>r.bytes))};
}

async function outputs(root) {
  const service=createExportSession({root});
  const p=template('phone');
  p.output.fps=24;
  const entries=[];
  let first;
  try {
    for (const cancel of [false,true,false]) {
      const start=performance.now();
      const handle=submitExport(service,p,{name:'재시도 검사',formats:['mp4']});
      if (cancel) {
        while (handle.busy && !(handle.progress.phase==='capture' && handle.progress.frames>=6)) await wait(30);
        handle.cancel();
      }
      const r=await handle.done;
      assert.equal(r.status,cancel?'cancelled':'complete',r.error);
      if (!first) first=r.files[0];
      assert.equal(await hashFile(join(root,first.path)),first.sha256);
      entries.push({status:r.status,elapsedMs:Math.round(performance.now()-start),nodeRss:process.memoryUsage().rss,
        frames:r.files[0]?.frames??0,bytes:r.files[0]?.bytes??0});
      console.log(entries.at(-1));
    }
  } finally {await service.close();}
  const files=await readdir(root,{recursive:true});
  assert.equal(files.filter(f=>f.endsWith('.mp4')).length,2);
  assert.ok(files.every(f=>!f.includes('.work')));
  return entries;
}

export async function measureSession(cycles=2) {
  const initial=children();
  const {retained,...p}=await withStudioPage((page,browser)=>preview(page,browser,cycles));
  await mkdir('dist',{recursive:true});
  const root=await mkdtemp('dist/soak-');
  const records=await outputs(root);
  await wait(1000);
  const remainingProcesses=retained.filter(alive).length+Math.max(0,children()-initial);
  const transitions=p.transitions,n=Object.keys(catalog).length;
  const expected=transitions.every((r,i)=>Object.values(r.disposed).every(v=>v===0)
    && JSON.stringify(r.live)===JSON.stringify(transitions[i%n].live));
  const growth=p.afterBytes-transitions[n-1].bytes;
  const stable=remainingProcesses===0 && expected && growth<8*1024*1024;
  return {...p,trackedProcesses:retained.length,remainingProcesses,exports:records,growth,stable};
}

if (import.meta.main) {
  const report=await measureSession();
  await save(qa+'/performance.json',report);
  console.log('after',report.afterBytes,'delta',report.growth,'live processes',report.remainingProcesses,report.stable);
  assert.ok(report.stable);
}
