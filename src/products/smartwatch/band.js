import * as T from 'three';
import {mesh,batch} from '../../engine/geometry.js';
import {coating} from '../packaging/material.js';
import {buildStrap,bandPoint} from '../shared/strap.js';

export function sportBand(parent,path,ctx,color) {
  const band=coating(ctx,color,.045);
  band.defines.SATIN=1;
  const dark=coating(ctx,'#0d1419',.035);
  const trim=new T.Group();
  parent.add(trim);
  const strips=[-1,1].map(side=>buildStrap(parent,path,band,side));
  for (let i=0;i<10;i++) {
    const p=bandPoint(path,-1,.54+i*.51,path.thickness/2+.003);
    const mark=mesh(trim,new T.SphereGeometry(.111,20,12),dark,0,p.y,p.z);
    mark.rotation.x=p.angle;
    mark.scale.set(1,1.16,.11);
  }
  for (const sign of [-1,1]) {
    const spline=Array.from({length:61},(_,i)=>{
      const p=bandPoint(path,1,path.length*i/60,path.thickness/2-.008);
      return new T.Vector3(sign*path.width*.398,p.y,p.z);
    });
    mesh(trim,new T.TubeGeometry(new T.CatmullRomCurve3(spline),80,.016,8),band);
  }
  batch(trim);
  return strips;
}
