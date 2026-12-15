import * as T from 'three';
import {mesh,plate} from '../../engine/geometry.js';
import {coating} from '../packaging/material.js';
import {print,lightPaint} from '../packaging/label.js';
import {mapMaterial} from '../shared/hardware.js';
import {poseCase} from './hinge.js';

function rounded(path,x,y,w,h,r) {
  const l=x-w/2,b=y-h/2,t=b+h,q=l+w;
  path.moveTo(l+r,b);
  path.lineTo(q-r,b);path.quadraticCurveTo(q,b,q,b+r);
  path.lineTo(q,t-r);path.quadraticCurveTo(q,t,q-r,t);
  path.lineTo(l+r,t);path.quadraticCurveTo(l,t,l,t-r);
  path.lineTo(l,b+r);path.quadraticCurveTo(l,b,l+r,b);
  path.closePath();
  return path;
}

export function buildCase(root,ctx,s,o) {
  const {w,d,h,seam}=s;
  const body=coating(ctx,o.color,.245),ink=coating(ctx,'#182035',.09);
  const trim=coating(ctx,'#909bb2',.84),lining=coating(ctx,'#454c68',.14);
  const r=.28*d;
  // The two rounded cavities run right down to the bottom contact plate.
  plate(root,body,0,.031*h,0,w*.941,d*.918,.062*h,r,.036,.143);
  const tray=rounded(new T.Shape(),0,0,w-.096,d-.096,r);
  for (const sign of [-1,1]) {
    tray.holes.push(rounded(new T.Path(),sign*w*.207,-d*.02,w*.388,d*.593,.112*d));
  }
  const geo=new T.ExtrudeGeometry(tray,{
    depth:seam-.052*h-.065,bevelSize:.042,bevelThickness:.032,bevelSegments:5,curveSegments:15,
  });
  const base=mesh(root,geo,body,0,.052*h,0);
  base.rotation.x=-Math.PI/2;
  for (const side of [-1,1]) {
    plate(root,lining,side*s.slot,.069*h,0,w*.347,d*.551,.026*h,r*.61,.021,.018);
  }
  // A recessed seam follows the outer perimeter without covering the wells.
  const border=rounded(new T.Shape(),0,0,w-.084,d-.084,r);
  border.holes.push(rounded(new T.Path(),0,0,w-.22,d-.22,r-.095));
  const seamRing=mesh(root,new T.ExtrudeGeometry(border,{depth:.036,bevelEnabled:false}),ink,0,seam-.047,0);
  seamRing.rotation.x=-Math.PI/2;
  const pivot=new T.Group();
  pivot.position.fromArray(poseCase(s,0).pivot);
  root.add(pivot);
  const capHeight=h-seam;
  const lid=plate(pivot,body,0,capHeight/2,d/2,w,d,capHeight,r,.24*capHeight,.034,16);
  plate(pivot,lining,0,.006,d/2,w-.19,d-.19,.011,r-.07,.003,.003);
  for (const sign of [-1,1]) {
    plate(pivot,ink,sign*s.slot,.0002,d/2,w*.34,d*.645,.006,.20*d,.002,.002);
  }
  const barrel=mesh(root,new T.CylinderGeometry(.093,.093,w*.59,32),trim,0,seam,-d/2);
  barrel.rotation.z=Math.PI/2;
  const texture=print(1024,192,(g,text)=>{
    text(ctx.project.brand.name,151,148,956,lightPaint(o.color)?'#172541':'#fcf9ea',700);
  });
  const word=mapMaterial(ctx,texture);
  word.transparent=true;
  word.depthWrite=false;
  word.defines.DECAL=1;
  const logo=mesh(root,new T.PlaneGeometry(w*.40,w*.075),word,0,h*.335,d/2+.002);
  const light=new T.MeshBasicMaterial({color:'#64ffc4'});
  const led=mesh(root,new T.SphereGeometry(.046,32,16),light,0,h*.505,d/2-.003);
  led.scale.set(2.19,1,.61);
  return {pivot,lid,barrel,logo,led,texture};
}
