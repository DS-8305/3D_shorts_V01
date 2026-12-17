import { reliefFilm } from './relief.js';
import { planPhotos } from './photos.js';
import { seedFor } from '../project/seed.js';
import { resolveProfile } from '../project/profile.js';
import { describeProduct } from '../products/shots.js';
import { resolveLook } from './looks.js';
import { planCuts } from './sequence.js';
import { makeMove, boxFor } from './moves.js';
import { planTitles } from './titles.js';
import { applyKeys, overrideIssues } from './overrides.js';

export function compileFilm(project, product) {
  const { output, direction, brand, seed }=project;
  const { duration, style, background, overrides }=direction;
  if (duration==='v2') throw new TypeError('V2는 보관한 전용 시간표를 사용합니다.');
  const profile=resolveProfile(output,duration);
  const look=resolveLook(style,background);
  const issues=overrideIssues(overrides,false);
  if (issues.length) throw new TypeError(issues[0].reason);
  if(project.story?.relief) return reliefFilm(project,profile,look);
  product??=describeProduct(project.product);
  const cuts=planCuts(product,profile,style);
  const events=[];
  let opened=false;
  for (const [index,cut] of cuts.entries()) {
    const { id, startFrame, action }=cut;
    const target=product.anchors[cut.anchor];
    const hold = cuts[index+1]?.action==='inspect';
    const lower = cuts[index-1]?.action==='inspect';
    const bounds=action==='explode' ? product.exploded : id==='action' || lower ? product.active
      : opened ? product.open : product.bounds;
    const box=boxFor(bounds);
    // For full shots the camera cannot approach the swept bounding sphere.
    const minDistance=cut.detail ? 4 : 4+box.max.distanceTo(box.min)*.5;
    Object.assign(cut,{ target, bounds, minDistance, opened, hold, lower, fullTurn:duration>=15, locked:false });
    const variation=(seedFor(seed,id)/4294967296-.5)*8;
    const config={ ...cut, profile, variation, speed:look.speed, heroAngle:product.heroAngle,heroYaw:product.heroYaw,orbits:product.orbits };
    cut.keys=makeMove(cut.move,target,config,bounds);
    cut.automatic=cut.keys;
    if (action==='open' || action==='flip' || (id==='action' && product.sustained)) opened=true;
    if (lower) events.push({type:'lower',cutId:id,frame:startFrame+Math.floor((cut.endFrame-startFrame)*.7)});
    events.push({type:'cut',cutId:id,frame:startFrame});
    if (id==='action' && product.sounds) {
      for (const [type,phase] of product.sounds) {
        events.push({type,cutId:id,frame:startFrame+Math.round((cut.endFrame-startFrame-1)*phase)});
      }
    } else if (!['still','orbit'].includes(action)) {
      events.push({ type:action,cutId:id,frame:startFrame+Math.floor((cut.endFrame-startFrame)*.42) });
    }
    if (cut.reason) issues.push({path:id,reason:cut.reason,hint:''});
  }
  applyKeys(cuts,overrides,issues);
  for (const cut of cuts) delete cut.automatic;
  const titles=planTitles(brand,cuts,profile);
  events.push({ type:'title',cutId:cuts.at(-1).id,frame:titles[0].startFrame });
  return {
    profile, seed, look, product, cuts, titles, events, issues,
    ...(project.story?{photos:planPhotos(cuts,project.story,product.tint),photosOnly:project.story.photosOnly}:{}),
    heroFrame:Math.floor((titles[0].readFrame+profile.frameCount-1)*.5),
  };
}
