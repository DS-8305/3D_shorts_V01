import * as T from 'three';
import {mesh} from '../../engine/geometry.js';
import {surface,roundEnd,mix,pipe,points} from '../shared/surface.js';
import {upperPoint,panelPoint} from './upper.js';
import {last} from './sole.js';

export function addLining(group,p,m,mark) {
  for (const side of [-1,1]) {
    const rim=u=>upperPoint(p,.062+.302*roundEnd(u),side,1);
    const lining=mesh(group,surface(60,10,(u,v)=>{
      const q=rim(u);
      q.y=mix(q.y,p.s*.91,v);
      q.z+=side*.38*v*Math.sin(Math.PI*u);
      q.x-=.34*v*Math.cos(Math.PI*u);
      return q;
    },side<0),m.lining);
    lining.material.side=T.DoubleSide;
    pipe(group,m.dark,.31,points(50,rim),64,12);
    const at=(u,v)=>panelPoint(p,mix(.358,.719,u),side,mix(.68,1,v),.112);
    mesh(group,surface(44,10,at,side<0),m.upper);
    pipe(group,m.dark,.054,points(32,u=>at(u,.08)),40);
    pipe(group,m.accent,.103,points(16,v=>at(.02,v)),19);
  }
  const l=last(p,.209);
  const tag=mesh(group,new T.PlaneGeometry(p.w*.281,p.w*.137),mark,l.x,l.rim+.45,l.center);
  tag.rotation.order='YXZ';
  tag.rotation.y=Math.PI/2;
  tag.rotation.x=-Math.PI/2;
  pipe(group,m.accent,.17,[.072,.037,.022,.011,.005].map((t,i)=>{
    const a=last(p,t);
    return new T.Vector3(a.x-.04,p.h*[.82,.97,.96,.72,.56][i],a.center);
  }),35);
}
