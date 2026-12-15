import * as T from 'three';
import {billet,mesh,batch} from '../../engine/geometry.js';
import {coating} from '../packaging/material.js';
import {linkFrames,buildStrap,bandPoint} from '../shared/strap.js';
import {facePlate} from '../shared/hardware.js';

export function dressBand(parent,path,ctx,o,metal) {
  const group=new T.Group();
  const {width:w,thickness:t}=path;
  const leather=o.band==='leather';
  const finish=coating(ctx,leather?o.bandColor:'#99a2ae',leather?.05:.73);
  const detail=coating(ctx,leather?'#cfaf87':'#414751',leather?.07:.52);
  if (leather) finish.defines.SATIN=1;
  parent.add(group);
  for (const side of [-1,1]) {
    for (const sign of [-1,1]) {
      facePlate(group,metal,sign*w*.563,path.center+side*(path.lug-.29),path.radius,
        w*.143,.91,.47,.11,.048);
    }
    const pin=mesh(group,new T.CylinderGeometry(.098,.098,w*1.235,18),detail,0,path.center+side*path.lug,path.radius);
    pin.rotation.z=Math.PI/2;
    if (leather) {
      buildStrap(group,path,finish,side);
      for (let i=.14;i<path.length;i+=.204) {
        const point=bandPoint(path,side,i,t/2+.004);
        for (const sign of [-1,1]) {
          const stitch=mesh(group,new T.BoxGeometry(.026,.123,.016),detail,sign*w*.38,point.y,point.z);
          stitch.rotation.x=point.angle;
        }
      }
    } else {
      for (const a of linkFrames(path,side)) {
        // Each pair of endpoints is shared with the neighbouring link.
        const block=(x,width,depth,mat,offset=0)=>{
          const part=mesh(group,billet(width,depth,a.length*.996,.054,.024,.024,4),
            mat,x,a.y-offset*Math.sin(a.angle),a.z+offset*Math.cos(a.angle));
          part.rotation.x=a.angle;
        };
        block(0,w*.97,t*.6,detail);
        block(0,w*.356,t,metal,.015);
        for (const sign of [-1,1]) block(sign*w*.345,w*.308,t*.92,finish);
      }
    }
  }
  batch(group);
  return group;
}
