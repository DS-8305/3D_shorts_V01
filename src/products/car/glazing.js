import * as T from 'three';
import {mesh,plate} from '../../engine/geometry.js';
import {surface,mix,points,pipe} from '../shared/surface.js';
import {deckPoint} from './body.js';

function roof(p,u,f) {
  const t=mix(.319,.553,u);
  const y=p.h*(1-.021*f*f-.055*(u*2-1)**2);
  return new T.Vector3(p.l*(t-.5),y,f*p.w*(.313+.015*Math.sin(u*Math.PI)));
}

export function windowPoint(p,u,v,side) {
  const t=mix(.126,.748,u);
  const q=deckPoint(p,t,side*.865).lerp(roof(p,u,side),v);
  q.z+=side*.018*p.w*Math.sin(Math.PI*v);
  return q;
}
function windshield(p,side,f,v) {
  const u=side>0?1:0;
  const q=deckPoint(p,side>0?.748:.126,f*.865).lerp(roof(p,u,f),v);
  q.z+=f*.018*p.w*Math.sin(Math.PI*v);
  q.x+=side*(1-f*f)*Math.sin(Math.PI*v)*p.l*.009;
  return q;
}

export function glaze(group,p,m) {
  mesh(group,surface(32,32,(u,v)=>roof(p,u,2*v-1),true),m.paint);
  for (const side of [-1,1]) {
    const at=(u,v)=>windowPoint(p,u,v,side);
    const pane=(u,v)=>windshield(p,side,2*u-1,v);
    mesh(group,surface(78,16,at,side<0),m.glass);
    mesh(group,surface(64,20,pane,side>0),m.glass);
    for (const end of [0,1]) {
      pipe(group,m.trim,.128,points(50,u=>at(u,end)),62);
      pipe(group,m.trim,.122,points(34,u=>pane(u,end)),40);
      pipe(group,m.paint,.208,points(32,u=>at(end,u)),40,12);
      if (!end) pipe(group,m.rim,.045,points(48,u=>at(u,.034)),60);
    }
    pipe(group,m.trim,.19,points(15,v=>at(mix(.49,.535,v),v)),22);
    pipe(group,m.trim,.079,points(15,v=>at(mix(.18,.16,v),v)),22);
    const mirror=at(.865,.18);
    const stem=mirror.clone().add(new T.Vector3(-.16,.12,side*.97));
    pipe(group,m.trim,.084,[mirror,stem],8);
    plate(group,m.paint,stem.x,stem.y,stem.z,1.24,.76,.53,.29,.22,.14);
    // Dark seat shells and head restraints remain visible through the glass.
    for (const x of [.023,-.159]) {
      const chair=plate(group,m.inner,x*p.l,p.h*.663,p.w*side*.184,.84,p.w*.211,p.h*.282,.29,.26,.14);
      chair.rotation.z=.14;
      plate(group,m.inner,x*p.l-.29,p.h*.828,p.w*side*.184,.90,1.79,1.18,.35,.26,.21);
    }
  }
  plate(group,m.inner,p.l*.158,p.h*.675,0,2.68,p.w*.61,.74,.32,.26,.19);
}
