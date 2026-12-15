import * as T from 'three';
import {mesh} from '../../engine/geometry.js';
import {disc,facePlate} from '../shared/hardware.js';

export const handPlanes={hour:.069,minute:.125,second:.179};
export function handAngles(startSeconds,elapsed,movement='sweep') {
  const t=startSeconds+(movement==='tick'?Math.floor(elapsed):elapsed);
  return {hour:(t%43200)/120,minute:(t%3600)/10,second:(t%60)*6};
}

export function hands(parent,r,metal,lume,accent) {
  const result={};
  for (const [key,z] of Object.entries(handPlanes)) {
    const hand=result[key]=new T.Group();
    parent.add(hand);
    hand.position.z=z;
    const len=r*({hour:.53,minute:.775,second:.90})[key];
    const width=r*({hour:.102,minute:.067,second:.016})[key];
    const mat=key==='second'?accent:metal;
    facePlate(hand,mat,0,len*.415,0,width,len*1.17,.028,width*.4,.005);
    if (key==='second') {
      disc(hand,accent,r*.053,.02,0,-r*.206,0);
      mesh(hand,new T.BoxGeometry(width,r*.13,.022),accent,0,-r*.155,0);
    } else facePlate(hand,lume,0,len*.552,.017,width*.48,len*.679,.009,width*.18,.003);
  }
  disc(parent,metal,r*.077,.21,0,0,.11);
  disc(parent,accent,r*.044,.032,0,0,.22);
  return result;
}
