import * as T from 'three';
import {mesh} from '../../engine/geometry.js';
import {surface,roundEnd,smooth,bell,mix,pipe,points} from '../shared/surface.js';
import {solePoint,last} from './sole.js';

export const neck=t=>Math.sqrt(Math.max(0,1-((t-.213)/.151)**2));
export function upperPoint(p,t,side,v) {
  const q=solePoint(p,t,side,1);
  const {center,edge,half}=last(p,t);
  const arch=.85+.15*bell(t,.352,.108)-.115*bell(t,.215,.08)-.614*smooth(.348,.82,t);
  const height=(p.h-q.y)*arch*Math.sqrt(edge);
  const theta=v*Math.PI/2;
  const z=half*mix(.95,.57*neck(t),1-Math.cos(theta))*(1-.085*Math.sin(Math.PI*v));
  return new T.Vector3(q.x,q.y+Math.sin(theta)*height,center+side*z);
}
export function upperShell(p,side) {
  return surface(120,30,(u,v)=>upperPoint(p,roundEnd(u),side,v),side<0);
}

export function panelPoint(p,t,side,v,off=.06) {
  const q=upperPoint(p,t,side,v);
  q.z+=side*Math.cos(v*1.57)*off;
  q.y+=Math.sin(v*1.57)*off;
  return q;
}

export function buildUpper(group,p,m) {
  for (const side of [-1,1]) {
    mesh(group,upperShell(p,side),m.upper);
    // Edge guards, suede quarters, two swept inlays and eyestay.
    const ribbon=(a,b,lo,hi,mat,off)=>{
      const at=(u,v)=>panelPoint(p,mix(a,b,u),side,mix(lo(u),hi(u),v),off);
      mesh(group,surface(50,7,at,side<0),mat);
      return at;
    };
    ribbon(.001,.29,()=>0,u=>.47-.31*u+.056*Math.sin(6*u),m.dark,.067);
    ribbon(.798,.999,()=>0,u=>.32+.11*Math.sin(4*u)+.79*u**3,m.piping,.047);
    ribbon(.03,.258,()=>.09,u=>.332-.193*u,m.accent,.094);
    ribbon(.236,.748,u=>.043+.178*(1-u)**2,u=>.083+.373*(1-u),m.dark,.066);
    ribbon(.245,.708,u=>.146+.198*(1-u)**2,u=>.174+.355*(1-u),m.accent,.105);
    ribbon(.311,.722,u=>.048+.11*(1-u)**2,u=>.066+.20*(1-u),m.piping,.103);
    const stay=ribbon(.333,.729,()=>.453,()=>.698,m.piping,.077);
    for (let i=0;i<26;i++) {
      const line=points(3,u=>{const v=stay((i+.73*u)/26,.082);v.z+=side*.028;v.y+=.026;return v;});
      pipe(group,m.lace,.022,line,4,5);
    }
    const welt=points(70,u=>panelPoint(p,mix(.004,.996,u),side,.017,.035));
    pipe(group,m.foam,.068,welt,94);
  }
}
