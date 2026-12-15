import {readFileSync} from 'node:fs';
import entries from '../../fixtures/catalog/index.json' with {type:'json'};
import {templateProject} from '../../src/editor/gallery.js';
import {productOptions} from '../../src/products/catalog.js';
import {parseProject} from '../../src/project/schema.js';
import assert from 'node:assert/strict';

export function reviewTemplates() {
  const examples=Object.fromEntries(entries.map(({example})=>[example,readFileSync('fixtures/projects/'+example+'.json','utf8')]));
  return entries.map(({id,campaign})=>{
    const p=templateProject(id,examples);
    p.product.options={...productOptions(id),...p.product.options};
    p.brand={...p.brand,name:'MORU',...campaign};
    p.direction={...p.direction,duration:5,overrides:[]};
    p.output={...p.output,fps:60,aspect:'9:16',size:'fhd'};
    assert.deepEqual(parseProject(p),p);
    return p;
  });
}

export function movieJobs() {
  const projects=reviewTemplates(),wide=structuredClone(projects.find(p=>p.product.id==='car'));
  wide.direction.duration=15;
  wide.output.aspect='16:9';
  wide.output.fps=30;
  return [...projects,wide].map(project=>({project,file:(project===wide?'car-wide':project.product.id)+'.mp4'}));
}
