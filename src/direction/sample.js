import { sampleRelief } from './relief.js';
import { sampleAction } from './actions.js';
import { sampleCamera } from './camera.js';
import { frameMove } from './moves.js';

export function sampleFilm(film,frame) {
  const { profile, cuts, titles:[cue], look, product }=film;
  if (!Number.isFinite(frame) || frame<0 || frame>=profile.frameCount) throw new RangeError('시간표 범위를 확인하세요.');
  if(product.relief) return sampleRelief(film,frame);
  const part=cuts.findIndex(c=>frame<c.endFrame);
  const cut=cuts[part];
  const phase=Math.min(1,(frame-cut.startFrame)/(cut.endFrame-cut.startFrame-1));
  const state=sampleAction(cut.action,phase,product,cut);
  let view=cut;
  if(product.tint && cut.lower && !cut.locked){
    // Follow the rod down rather than keeping the empty space above a shut tube.
    const bounds=product.bounds;
    const min=bounds.min.map((value,i)=>value+(product.active.min[i]-value)*state.lift);
    const max=bounds.max.map((value,i)=>value+(product.active.max[i]-value)*state.lift);
    view={...cut,bounds:{min,max}};
  }
  const camera=frameMove(sampleCamera(cut.keys,frame,cut),view,profile);
  if(product.tint && !cut.locked) {
    if(cut.action==='inspect'){
      camera.roll+=.53-.36*phase;
      camera.yaw+=-24+43*phase;
      camera.aperture=.36;
    } else if(cut.id==='parts' || cut.id==='intro') camera.roll+=.22*(1.-phase);
  }
  if (cut.action==='reveal' && !cut.locked) {
    const u=Math.max(0,Math.min(1,(phase-.32)/.18));
    const weight=u*u*(3-2*u);
    const {slot,d,h,seatY}=product.caseSize;
    const height=seatY+h*1.39*(state.left*(1-weight)+state.right*weight);
    const a=camera.yaw*Math.PI/180,b=camera.el*Math.PI/180;
    const [x,y,z]=camera.focus;
    camera.focusOffset=-((slot*(2*weight-1)-x)*Math.sin(a)+(.23*d-z)*Math.cos(a))*Math.cos(b)-(height-y)*Math.sin(b);
    camera.aperture=.22;
  }
  const reveal=Math.max(0,Math.min(1,(frame-cue.startFrame)/(cue.readFrame-cue.startFrame)));
  return {
    ...camera,...state, frame, t:frame/profile.fps, name:cut.id, part, phase,
    light:.5-.5*Math.cos(phase*Math.PI*look.speed), title:reveal*reveal*(3-2*reveal),
  };
}
