import * as T from 'three';
import {batch,mesh} from '../../engine/geometry.js';
import {disc,rim} from '../shared/hardware.js';
import {pipe} from '../shared/surface.js';

export function wheelPose(distance,radius,side) {
  return -side*distance/radius;
}
export function wheelCenters(p) {
  return [-1,1].flatMap(side=>p.axles.map(x=>({x,y:p.r,z:side*(p.w*.486-p.r*.269)})));
}
export function addWheels(parent,p,m) {
  const wheels=[];
  for (const {x,y,z} of wheelCenters(p)) {
    const side=Math.sign(z),axle=new T.Group(),spinning=new T.Group();
    axle.position.set(x,y,z);
    if (side<0) axle.rotation.y=Math.PI;
    parent.add(axle); axle.add(spinning);
    const r=p.r;
    disc(spinning,m.tire,r,r*.419,0,0,0,96);
    for (const sign of [-1,1]) {
      rim(spinning,m.tire,.882*r,.118*r,sign*r*.169);
      rim(spinning,m.inner,.828*r,.018*r,sign*.278*r);
    }
    for (const dz of [-.118,0,.118]) rim(spinning,m.inner,.991*r,.009*r,dz*r);
    disc(spinning,m.trim,.779*r,.06*r,0,0,.253*r);
    rim(spinning,m.rim,.727*r,.041*r,.287*r);
    disc(spinning,m.rotor,.592*r,.033*r,0,0,.284*r);
    for (const rad of [.40,.49,.54]) rim(spinning,m.inner,rad*r,.007*r,.304*r);
    mesh(axle,new T.BoxGeometry(.255*r,.52*r,.06*r),m.marker,-.452*r,0,.312*r);
    const point=(a,rho,h)=>new T.Vector3(r*Math.cos(a)*rho,r*Math.sin(a)*rho,r*h);
    for (let i=0;i<5;i++) {
      const a=i*Math.PI*.4+.29;
      for (const s of [-1,1]) {
        const path=[point(a,.135,.361),point(a+s*.149,.38,.348),point(a+s*.235+.1,.726,.322)];
        pipe(spinning,m.rim,.053*r,path,10);
      }
      const q=point(a,.105,.411);
      disc(spinning,m.inner,.026*r,.037*r,q.x,q.y,q.z,12);
    }
    disc(spinning,m.rim,.181*r,.096*r,0,0,.36*r);
    disc(spinning,m.trim,.074*r,.04*r,0,0,.407*r);
    batch(spinning);
    wheels.push({spinning,axle,side});
  }
  return wheels;
}
