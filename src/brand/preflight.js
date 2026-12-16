import { layoutBrand } from './layout.js';
import { canvasMetrics } from './paint.js';
import { endBox, zones } from '../direction/titles.js';
import { resolveProfile } from '../project/profile.js';

// The largest available box is the dedicated end card. In a browser use the
// same fonts as the renderer. Node can reject unambiguous overflow without
// requiring a browser for HTML-only exports. Capture also checks the real layout.
function minimumWidth(text,size) {
  let em=0;
  for (const c of text) {
    if (/[가-힣一-鿿ぁ-ヿ]/u.test(c)) em+=.8;
    else if (/[!-~]/.test(c)) em+=.2;
  }
  return em*size;
}
let measure;
export function copyIssues(p) {
  if (p.direction.duration==='v2') return [];
  const profile=resolveProfile(p.output,p.direction.duration);
  const box=(p.story && (p.product.options.container!=='tint'||p.story.photosOnly))||p.photo?.mode==='ending' ? zones(profile).box : endBox(profile);
  const scale=Math.min(profile.width,profile.height)/1080;
  measure??=typeof document==='undefined' ? minimumWidth : canvasMetrics(document.createElement('canvas').getContext('2d'));
  return layoutBrand(p.brand,{width:box.width/scale,height:box.height/scale},measure).issues;
}
export const copyHint=i=>i.path+' · '+i.reason+' '+i.hint;
