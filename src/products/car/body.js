import * as T from 'three';
import {mesh} from '../../engine/geometry.js';
import {surface,mix,smooth,bell,points,pipe} from '../shared/surface.js';

// A 1:12 chassis keeps the entire sweep within the shared studio's camera range.
export function carSize(o) {
  const l=o.lengthMm/120,w=o.widthMm/120,h=o.heightMm/120;
  const r=Math.min(l*.080,h*.253);
  return {l,w,h,r,axles:[-.312*l,.305*l],wheelbase:.617*l,run:l*.105};
}

export function belt(p,t) {
  return p.h*(.627+.036*bell(t,.171,.115)+.024*bell(t,.789,.126)
    -.137*smooth(.79,1.048,t)+.016*bell(t,.033,.08));
}
export function halfWidth(p,t) {
  const radius=u=>1-Math.sqrt(Math.max(0,1-Math.max(0,u)**2));
  return p.w*(.466+.033*bell(t,.18,.115)+.027*bell(t,.803,.108)
    -.118*radius((t-.914)/.086)-.091*radius((.071-t)/.071));
}

export function opening(p,x) {
  const dx=Math.min(...p.axles.map(a=>Math.abs(x-a)));
  const rad=1.092*p.r;
  const floor=p.h*(.103+.027*smooth(.347,.5,Math.abs(x/p.l)));
  if (dx>rad) return floor;
  const arch=p.r+Math.sqrt(Math.max(0,rad*rad-dx*dx));
  return mix(floor,arch,smooth(rad,rad*.978,dx));
}

export function sectionAt(p,t,v,side) {
  const x=p.l*(t-.5),base=opening(p,x),y=mix(base,belt(p,t),v);
  const level=y/p.h;
  const shoulder=1-.051*(1-v)**4-.044*v**6+.017*Math.sin(v*Math.PI)
    -.022*bell(level,.325,.081)*bell(t,.5,.26);
  const z=side*halfWidth(p,t)*shoulder;
  return new T.Vector3(x,y,z);
}
export function bodySurface(p,side) {
  return surface(420,18,(u,v)=>sectionAt(p,u,v,side),side<0);
}

export function deckPoint(p,t,f) {
  const edge=sectionAt(p,t,1,1);
  const bump=p.h*((.037+.016*bell(t,.79,.15))*(1-f*f)+.022*Math.sin(Math.PI*f)**2*bell(t,.818,.13));
  return new T.Vector3(edge.x,edge.y+bump,edge.z*f);
}

export function fascia(p,side,f,v) {
  const edge=sectionAt(p,side>0?1:0,v,1);
  const bow=1-f*f;
  const x=edge.x+side*bow*p.l*(.009+.01*Math.sin(v*Math.PI));
  return new T.Vector3(x,edge.y+v*(deckPoint(p,side>0?1:0,f).y-belt(p,side>0?1:0)),edge.z*f);
}

export function buildBody(g,p,m) {
  for (const side of [-1,1]) {
    mesh(g,bodySurface(p,side),m.paint);
    mesh(g,surface(84,24,(u,v)=>fascia(p,side,2*u-1,v),side>0),m.paint);
    // Close the curved lip between the end of the hood and the bumper.
    mesh(g,surface(84,4,(u,v)=>{
      const a=deckPoint(p,side>0?1:0,2*u-1);
      return a.lerp(fascia(p,side,2*u-1,1),v);
    },side<0),m.paint);
    for (const a of p.axles) {
      const path=points(86,u=>{
        const x=a+p.r*1.092*Math.sin((u-.5)*Math.PI);
        const q=sectionAt(p,x/p.l+.5,0,side);
        q.z+=side*.022;return q;
      });
      pipe(g,m.trim,.091,path,105);
      mesh(g,surface(90,3,(u,v)=>{
        const x=a+p.r*1.092*Math.sin((u-.5)*Math.PI);
        const q=sectionAt(p,x/p.l+.5,0,side);
        q.z-=side*2.1*v;
        return q;
      },side<0),m.inner);
    }
    pipe(g,m.trim,.128,points(36,u=>sectionAt(p,mix(.289,.704,u),.018,side)),44);
  }
  mesh(g,surface(140,44,(u,v)=>deckPoint(p,u,v*2-1),true),m.paint);
  mesh(g,new T.BoxGeometry(p.l*.976,.33,p.w*.702),m.inner,0,p.h*.122,0);
  mesh(g,new T.BoxGeometry(p.l*.80,p.h*.32,p.w*.645),m.inner,0,p.h*.309,0);
}
