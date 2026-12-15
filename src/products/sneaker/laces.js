import * as T from 'three';
import {mesh} from '../../engine/geometry.js';
import {mix,pipe,points} from '../shared/surface.js';
import {panelPoint} from './upper.js';

export function lacePaths(p) {
  const radius=.114;
  // Steep insteps put the closest points on opposite sides of the crossing.
  // Increase the overpass height with the rise-to-run ratio of the last.
  const crossing=.343+.83*Math.max(0,p.h/p.l-.44);
  const rows=points(5,u=>mix(.387,.686,u));
  const holes=rows.map(t=>[-1,1].map(side=>panelPoint(p,t,side,.605,.19)));
  const pairs=rows.slice(1).map((end,i)=>[-1,1].map(sign=>{
    const line=points(24,u=>{
      const side=u<.5?sign:-sign;
      const v=.605+.395*(1-Math.abs(2*u-1));
      const lift=Math.sin(u*Math.PI);
      return panelPoint(p,mix(rows[i],end,u),side,v,.19+.21*lift+(sign<0?crossing:0)*lift**3);
    });
    return new T.CatmullRomCurve3(line,false,'catmullrom');
  }));
  return {holes,pairs,radius,rows};
}

export function addSneakerDetail(group,p,m) {
  const {pairs,radius,holes,rows}=lacePaths(p);
  for (const [i,pair] of holes.entries()) for (const [j,q] of pair.entries()) {
    const side=j===0?-1:1;
    const tangent=panelPoint(p,rows[i],side,.62).sub(panelPoint(p,rows[i],side,.59));
    const normal=new T.Vector3(1,0,0).cross(tangent).multiplyScalar(side).normalize();
    const ring=mesh(group,new T.TorusGeometry(.212,.058,7,20),m.metal,q.x,q.y,q.z);
    ring.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),normal);
    const center=q.clone().addScaledVector(normal,-.038);
    const disk=mesh(group,new T.CircleGeometry(.21,22),m.dark,center.x,center.y,center.z);
    disk.quaternion.copy(ring.quaternion);
  }
  for (const pair of pairs) for (const path of pair) pipe(group,m.lace,radius,path,35,9);
  for (const t of [rows[0],rows.at(-1)]) {
    const lip=points(20,u=>panelPoint(p,t+(u-u*u)*(t===rows[0]?-.092:.093),u<.5?-1:1,
      .605+.395*(1-Math.abs(2*u-1)),.19+.22*Math.sin(Math.PI*u)));
    pipe(group,m.lace,radius,lip,30);
  }
}
