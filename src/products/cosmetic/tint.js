import * as T from 'three';
import { upright } from '../packaging/index.js';
import { acrylic,capArt,detailMaterial,shellGeometry } from './acrylic.js';

function attach(parent,geometry,material,y) {
  const part=new T.Mesh(geometry,material);
  part.position.y=y;
  parent.add(part);
  return part;
}

// The applicator has an elliptical cross-section and a slightly angled toe.
function brush(radius,length) {
  const geo=new T.SphereGeometry(1,64,48);
  const p=geo.attributes.position;
  for(let i=0;i<p.count;i++){
    const t=p.getY(i);
    p.setXYZ(i,radius*(p.getX(i)*(1-.17*t)+.23*(t-1)),length*.5*t,
      radius*(.72*p.getZ(i)-.16*t*t));
  }
  geo.computeVertexNormals();
  return geo;
}

export function createTint(context,options) {
  const w=options.widthMm/10,h=options.heightMm/10,split=h*.742;
  const root=new T.Group(),lid=new T.Group();
  const art=capArt(context.project.brand);
  const seam=w*.005,body=split-seam,cap=h-split;
  const relief=(options.relief??52)/100;
  const wall=attach(root,shellGeometry(w,body,relief),acrylic(context,options,body,art),body/2);
  const cover=attach(lid,shellGeometry(w,cap),acrylic(context,options,cap,art,true),cap/2);
  wall.renderOrder=2;
  cover.renderOrder=3;
  const neck=split+w*.195;
  const metal=detailMaterial(context,'#cfd1d9','STEEL',neck);
  const collar=attach(root,new T.CylinderGeometry(.224*w,.235*w,.197*w,80,1,true),metal,split+.096*w);
  for(let i=0;i<4;i++){
    const y=split+w*(.023+i*.052);
    const ring=attach(root,new T.TorusGeometry(w*.23,w*.014,12,92),metal,y);
    ring.rotation.x=Math.PI/2;
  }
  const lip=attach(root,new T.RingGeometry(.126*w,.234*w,96),metal,neck);
  lip.rotation.x=-Math.PI/2;
  const stemLength=h*.52,tipLength=h*.104;
  const rod=detailMaterial(context,'#fffbf6','ROD',neck);
  const stem=attach(lid,new T.CylinderGeometry(.058*w,.034*w,stemLength+.022*h,48),rod,-stemLength/2-.011*h);
  const bristles=detailMaterial(context,options.color,'FLOCK',neck);
  const tip=attach(lid,brush(w*.094,tipLength),bristles,-stemLength-tipLength*.434);
  root.add(lid);
  return upright(context,options,{
    root,roundBase:false,anchors:{wall,lid,stem,tip,detail:cover,collar},
    textures:[art],
    pose:amount=>({
      y:split+h*.81*amount,
      rotation:-.28*Math.min(1,amount*6)-amount*.21,
    }),
  });
}
