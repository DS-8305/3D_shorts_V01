import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { compileFilm } from '../../src/direction/compile.js';
import { sampleFilm } from '../../src/direction/sample.js';
import { soundEvents } from '../../src/audio/events.js';
import { mixFilmAudio } from '../../src/audio/mix.js';
import { catalog } from '../../src/products/catalog.js';
import { withStudioPage } from './studio-page.mjs';
import { template } from './coverage.mjs';
import { qa,save } from './render.mjs';

const hash=v=>createHash('sha256').update(v).digest('hex');

export async function compareRuns(project,page) {
  const film=compileFilm(project),n=film.profile.frameCount;
  const frames=[0,Math.floor(.23*n),Math.floor(.5*n),film.heroFrame,n-1];
  const jump=[4,1,3,0,2].map(i=>frames[i]);
  const orders=[frames,jump,frames,jump];
  const signatures=orders.map(order=>{
    const f=compileFilm(structuredClone(project));
    const poses=order.map(i=>sampleFilm(f,i)).sort((a,b)=>a.frame-b.frame);
    return {timeline:hash(JSON.stringify([f.cuts,poses,soundEvents(f)])),pcm:hash(mixFilmAudio(f,project.audio))};
  });
  for (const current of signatures) assert.deepEqual(current,signatures[0]);
  const changed=structuredClone(project),hero=sampleFilm(film,film.heroFrame);
  changed.direction.overrides=[{cutId:hero.name,frame:hero.frame-film.cuts[hero.part].startFrame,yaw:hero.yaw+14}];
  const stats=await page.evaluate(({project,orders,changed})=>{
    const canvas=document.querySelector('canvas');
    const s=studioTest.createStudio(canvas,project,'output');
    const {width,height}=s.profile;
    const gl=s.context.renderer.getContext();
    const read=(i,f=s.film)=>{
      s.drawFrame(i,f);
      const pixels=new Uint8Array(width*height*4);
      gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      if (gl.isContextLost() || gl.getError()!==gl.NO_ERROR) throw Error('WebGL readback');
      return pixels;
    };
    const diff=(a,b)=>{
      let sum=0,max=0,at=0;
      for (let i=0;i<a.length;i++) {
        if (i%4===3) continue;
        const d=Math.abs(a[i]-b[i]);
        sum+=d;
        if (d>max) {max=d;at=i;}
      }
      return {mae:Number((sum/(width*height*3)).toFixed(8)),max,
        xy:max?[Math.floor(at/4)%width,height-1-Math.floor(at/4/width)]:null};
    };
    try {
      const originals=new Map();
      const errors=[];
      for (const [pass,order] of orders.entries()) for (const frame of order) {
        const pixels=read(frame);
        if (!pass) originals.set(frame,pixels);
        else errors.push({pass,frame,...diff(originals.get(frame),pixels)});
      }
      const hero=s.heroFrame;
      const change=diff(originals.get(hero),read(hero,studioTest.compileFilm(changed)));
      return {renderer:gl.getParameter(gl.RENDERER),mae:Math.max(...errors.map(e=>e.mae)),
        max:Math.max(...errors.map(e=>e.max)),differences:errors.filter(e=>e.max>0),changedMae:change.mae,changedAt:change.xy};
    } finally {s.dispose();}
  },{project,orders,changed});
  const limit=.02;
  const stable=stats.mae<=limit && stats.max<=8 && stats.changedMae>limit;
  return {id:project.product.id,orders:orders.length,samples:frames.length,frames,jump,
    ...signatures[0],...stats,limit,stable};
}

if (import.meta.main) await withStudioPage(async page=>{
  const rows=[];
  for (const id of Object.keys(catalog)) {
    const row=await compareRuns(template(id),page);
    rows.push(row);
    console.log(id,row.mae,row.max,row.changedMae,row.stable);
  }
  await save(qa+'/repeatability.json',rows);
  assert.ok(rows.every(r=>r.stable));
});
