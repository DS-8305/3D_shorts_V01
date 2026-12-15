import {handAngles} from './hands.js';

export function sampleWatch(needles,start,movement,t) {
  const angles=handAngles(start,t,movement);
  for (const [name,deg] of Object.entries(angles)) needles[name].rotation.z=-deg*Math.PI/180;
  return angles;
}
