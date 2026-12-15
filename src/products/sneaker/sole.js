import * as T from 'three';
import {mesh} from '../../engine/geometry.js';
import {surface,roundEnd,smooth,bell,mix} from '../shared/surface.js';

export function shoeSize(o,side) {
  return {l:o.lengthMm/10,w:o.widthMm/10,h:o.heightMm/10,s:o.soleMm/10,side};
}

export function last(p,t) {
  const edge=Math.sqrt(Math.max(.000001,1-(2*t-1)**6));
  const half=p.w*.5*edge*(.815-.104*bell(t,.37,.128)+.191*bell(t,.72,.208));
  const center=p.w*p.side*(.051*bell(t,.42,.145)-.074*bell(t,.92,.152));
  const floor=p.s*(.16*smooth(.112,0,t)+.65*smooth(.765,1.02,t)+.13*bell(t,.41,.069)*smooth(.22,.33,t)*(1-smooth(.49,.62,t)));
  const rim=floor+p.s*(.947+.118*bell(t,.11,.25)-.279*smooth(.49,.93,t));
  return {x:p.l*(t-.5),edge,half,center,floor,rim};
}

export function solePoint(p,t,side,v) {
  const {x,center,half,floor,rim}=last(p,t);
  const z=half*(.906+.087*Math.sin(Math.PI*v)+.044*v+.016*Math.sin(v*Math.PI*4));
  return new T.Vector3(x,mix(floor,rim,v),center+side*z);
}
export function soleWall(p,side=1,lo=0,hi=1) {
  return surface(120,12,(u,v)=>solePoint(p,roundEnd(u),side,mix(lo,hi,v)),side<0);
}
export function buildSole(parent,p,m) {
  for (const side of [-1,1]) {
    for (const [lo,hi,material] of [[0,.152,m.rubber],[.152,.214,m.accent],[.214,.91,m.foam],[.91,1,m.piping]]) {
      mesh(parent,soleWall(p,side,lo,hi),material);
    }
    for (const [a,b,mat,base] of [[.035,.39,m.dark,.56],[.07,.33,m.accent,.56],[.49,.94,m.piping,.44]]) {
      mesh(parent,surface(42,4,(u,v)=>{
        const t=mix(a,b,u);
        const y=base+.103*Math.cos(4*u)+(v-.5)*(.06+.21*Math.sin(Math.PI*u))*(mat===m.dark?1.38:1);
        const q=solePoint(p,t,side,y);
        q.z+=side*(mat===m.accent?.101:.064);
        return q;
      },side<0),mat);
    }
  }
  for (const v of [0,1]) mesh(parent,surface(120,8,(u,k)=>{
    const t=roundEnd(u);
    return solePoint(p,t,-1,v).lerp(solePoint(p,t,1,v),k);
  },v===1),v?m.dark:m.rubber);
  for (const t of [0,1]) mesh(parent,surface(3,16,(u,v)=>solePoint(p,t,-1,v).lerp(solePoint(p,t,1,v),u),t===1),m.foam);
}
