import { compileFilm } from '../direction/compile.js';
import { overrideIssues } from '../direction/overrides.js';

export function editCamera(project,cutId,change) {
  const next=structuredClone(project);
  const d=next.direction;
  d.overrides=d.overrides.filter(k=>k.cutId!==cutId || (!change.clear && k.frame!==change.frame));
  if (!change.clear && !change.remove) d.overrides.push({...change,cutId});
  const issues=overrideIssues(d.overrides,d.duration==='v2');
  return issues.length ? issues : next;
}

// Only style changes stretch local timing. Explicit format changes retain
// original frame numbers and the existing out-of-range warnings.
export function retimeStyle(project,style) {
  const next=structuredClone(project);
  next.direction.style=style;
  if (!next.direction.overrides.length) return next;
  const oldCuts=compileFilm(project).cuts;
  const newCuts=compileFilm(next).cuts;
  for (const c of newCuts) {
    const old=oldCuts.find(k=>k.id===c.id);
    if (!old) continue;
    const before=old.endFrame-old.startFrame-1, after=c.endFrame-c.startFrame-1;
    const all=next.direction.overrides.filter(k=>k.cutId===c.id);
    const keys=all.filter(k=>k.frame<=before).sort((a,b)=>a.frame-b.frame);
    if (keys.length>after+1 || all.some(k=>k.frame>before && k.frame<=after)) continue;
    let previous=-1;
    for (const [i,k] of keys.entries()) {
      const target=Math.round(k.frame*after/before);
      k.frame=Math.max(previous+1,Math.min(after+1-keys.length+i,target));
      previous=k.frame;
    }
  }
  return next;
}
