import * as T from 'three';
import {mesh} from '../../engine/geometry.js';
import {productDefinition} from '../catalog.js';
import {coating} from '../packaging/material.js';
import {strapPath,timeSeconds} from '../shared/strap.js';
import {disc,rim,crownAt,crystal,assemble,bandSupport} from '../shared/hardware.js';
import {makeDial} from './dial.js';
import {hands} from './hands.js';
import {dressBand} from './band.js';
import {sampleWatch} from './actions.js';

export const watch=productDefinition('watch',(context,o)=>{
  const root=new T.Group(),path=strapPath(o),start=timeSeconds(o.startTime);
  const {w,d,center,z}=path,r=w/2;
  const metal=coating(context,o.color,.94),shadow=coating(context,'#20272a',.57);
  const lume=coating(context,'#fdebc6',.08),accent=coating(context,'#f55139',.13);
  const band=dressBand(root,path,context,o,metal);
  const crown=crownAt(root,path,metal,shadow,0);
  const housing=new T.Group();
  root.add(housing);
  housing.position.set(0,center,z);
  disc(housing,shadow,r*.915,d,0,0,0,144);
  disc(housing,metal,r,d*.70,0,0,-.04*d,160);
  rim(housing,metal,r*.953,.046*r,d*.295);
  disc(housing,metal,r*.958,d*.139,0,0,d*.39,160);
  rim(housing,shadow,r*.868,r*.017,d*.465);
  const face=new T.Group();
  housing.add(face);
  face.position.z=d/2+.01;
  const {dial,texture,ticks}=makeDial(face,r*.852,context,o.dialColor,metal,lume);
  const needles=hands(face,r*.852,metal,lume,accent);
  const bezel=mesh(face,new T.CylinderGeometry(r*.889,r*.897,.261,160,1,true),metal,0,0,.119);
  bezel.rotation.x=Math.PI/2;
  rim(face,metal,r*.877,.038*r,.257);
  rim(face,shadow,r*.834,.009*r,.249);
  const glass=mesh(face,new T.CircleGeometry(r*.85,160),crystal(context),0,0,.26);
  function wind(s) {
    crown.rotation.x=s.crown??0;
    dial.userData.angles=sampleWatch(needles,start,o.movement,s.t);
  }
  return assemble(context,root,{crown,band,dial,ticks,glass,bezel,...needles},{wind},wind,[texture],bandSupport(path,root));
});
