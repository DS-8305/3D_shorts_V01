import assert from 'node:assert/strict';
import { readFileSync,mkdirSync,writeFileSync,existsSync } from 'node:fs';
import { catalog } from '../../src/products/catalog.js';
import { aspects,sizes,rates,durations,resolveProfile } from '../../src/project/profile.js';
import { styles } from '../../src/direction/looks.js';
import { compileFilm } from '../../src/direction/compile.js';
import { sampleFilm } from '../../src/direction/sample.js';
import { parseProject } from '../../src/project/schema.js';

export const samples=[
  ['macbook','16:9','fhd',15,60,'minimal'],
  ['phone','9:16','fhd',5,30,'future'],
  ['perfume','1:1','fhd',10,24,'luxury'],
  ['can','4:5','fhd',20,120,'minimal'],
  ['macbook','16:9','4k',5,120,'future'],
  ['earbuds','9:16','4k',10,60,'minimal'],
  ['watch','1:1','4k',30,30,'luxury'],
  ['car','4:5','4k',5,24,'future'],
].map(([product,aspect,size,duration,fps,style],i)=>({id:'M'+(i+1),product,aspect,size,duration,fps,style}));
const read=path=>JSON.parse(readFileSync(path,'utf8'));
const ids=Object.keys(catalog);
export const template=id=>read('evidence/products/ten/'+id+'.json');
export function projectFor(s) {
  const p=template(s.product);
  Object.assign(p.direction,{style:s.style,duration:s.duration,overrides:[]});
  Object.assign(p.output,{size:s.size,aspect:s.aspect,fps:s.fps,formats:['mp4']});
  assert.ok(!Array.isArray(parseProject(p)));
  return p;
}
export function buildCoverage(selected=samples) {
  const keys=new Set(),profiles=new Set(),options=Object.keys(styles);
  let boundaries=0;
  for (const id of ids) {
    const p=template(id);
    for (const aspect of aspects) for (const size of sizes) for (const fps of rates) for (const duration of durations) {
      const profile=[aspect,size,fps,duration].join('/');
      profiles.add(profile);
      for (const style of options) {
        const key=[id,profile,style].join('/');
        assert.ok(!keys.has(key));keys.add(key);
        Object.assign(p.direction,{style,duration});
        Object.assign(p.output,{aspect,size,fps});
        const film=compileFilm(p);
        let frame=0;
        for (const c of film.cuts) {
          assert.equal(c.startFrame,frame);
          assert.ok(Number.isInteger(c.endFrame) && c.endFrame>frame);
          for (const f of [frame,Math.floor((frame+c.endFrame)/2),c.endFrame-1]) {
            const pose=sampleFilm(film,f);
            assert.equal(pose.name,c.id);
            assert.ok([pose.yaw,pose.el,pose.fov,...pose.focus].every(Number.isFinite),key);
            boundaries++;
          }
          frame=c.endFrame;
        }
        assert.equal(frame,fps*duration);
        assert.ok(film.heroFrame>=0 && film.heroFrame<frame);
      }
    }
  }
  const previous=[...ids,'car-wide'].filter(id=>existsSync('evidence/products/ten/'+id+'.mp4')).map(id=>{
    const p=template(id);
    return {id,product:p.product.id,style:p.direction.style,duration:p.direction.duration,
      aspect:p.output.aspect,fps:p.output.fps,size:p.output.size};
  });
  const missing=[];
  for (const [k,values] of Object.entries({product:ids,aspect:aspects,size:sizes,fps:rates,duration:durations,style:options})) {
    for (const v of values) if (![...previous,...selected].some(r=>r[k]===v)) missing.push(k+':'+v);
  }
  const planned=selected.map(s=>({...s,...resolveProfile(s,s.duration)}));
  return {profiles:profiles.size,timelines:keys.size,boundaries,previous,planned,missing};
}
if (import.meta.main) {
  const report=buildCoverage();
  mkdirSync('evidence/qa',{recursive:true});
  writeFileSync('evidence/qa/coverage.json',JSON.stringify(report,null,2)+'\n');
  console.log(report.profiles,report.timelines,report.boundaries,report.missing);
}
