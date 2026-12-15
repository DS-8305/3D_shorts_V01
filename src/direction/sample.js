import { sampleAction } from './actions.js';
import { sampleCamera } from './camera.js';
import { frameMove } from './moves.js';

export function sampleFilm(film,frame) {
  const { profile, cuts, titles:[cue], look, product }=film;
  if (!Number.isFinite(frame) || frame<0 || frame>=profile.frameCount) throw new RangeError('시간표 범위를 확인하세요.');
  const part=cuts.findIndex(c=>frame<c.endFrame);
  const cut=cuts[part];
  const phase=Math.min(1,(frame-cut.startFrame)/(cut.endFrame-cut.startFrame-1));
  const camera=frameMove(sampleCamera(cut.keys,frame,cut),cut,profile);
  const state=sampleAction(cut.action,phase,product,cut);
  const reveal=Math.max(0,Math.min(1,(frame-cue.startFrame)/(cue.readFrame-cue.startFrame)));
  return {
    ...camera,...state, frame, t:frame/profile.fps, name:cut.id, part, phase,
    light:.5-.5*Math.cos(phase*Math.PI*look.speed), title:reveal*reveal*(3-2*reveal),
  };
}
