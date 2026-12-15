import { createHash } from 'node:crypto';
import { productOptions } from '../products/catalog.js';
import { parseProject } from '../project/schema.js';

// UI, diagnostics and packaging changes do not invalidate previously verified
// output. Bump this explicitly whenever renderer or encoding semantics change.
export const version='0.9.0';
function ordered(v) {
  if (Array.isArray(v)) return v.map(ordered);
  if (!v || typeof v!=='object') return v;
  return Object.fromEntries(Object.keys(v).sort().map(k=>[k,ordered(v[k])]));
}
export const digest=value=>createHash('sha256').update(JSON.stringify(ordered(value))).digest('hex');

export function normalize(project) {
  const p=parseProject(project);
  if (Array.isArray(p)) throw Error('프로젝트 설정을 확인하세요.');
  p.output.formats.sort();
  p.product.options={...productOptions(p.product.id),...p.product.options};
  for (const part of [p.brand,p.product.options]) {
    for (const key of Object.keys(part)) if (/color$/i.test(key)) part[key]=part[key].toLowerCase();
  }
  return p;
}
export const jobKey=(project,generator=version)=>digest({generator,project:normalize(project)});
export const planKey=jobs=>digest(jobs.map(({id,name,lines})=>({id,name,lines}))).slice(0,24);
