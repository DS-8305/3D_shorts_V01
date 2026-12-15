import * as T from 'three';
import {productDefinition} from '../catalog.js';
import {batch} from '../../engine/geometry.js';
import {assemble,mapMaterial} from '../shared/hardware.js';
import {print} from '../packaging/label.js';
import {carSize,buildBody} from './body.js';
import {finishes,addCarTrim} from './trim.js';
import {glaze} from './glazing.js';
import {addWheels,wheelPose} from './wheels.js';
import {sampleCar} from './actions.js';

export const car=productDefinition('car',(ctx,o)=>{
  const p=carSize(o),group=new T.Group(),m=finishes(ctx,o);
  const label=print(640,132,(g,text,w,h)=>{
    g.fillStyle='#101728';g.fillRect(0,0,w,h);
    text(ctx.project.brand.name,103,104,549,'#f2f7ff',750);
  });
  buildBody(group,p,m);
  glaze(group,p,m);
  addCarTrim(group,p,m,mapMaterial(ctx,label));
  batch(group);
  const wheels=addWheels(group,p,m);
  const start=sampleCar(p,0,o.drive);
  function cruise(state) {
    const {travel,lamps,sweep}=state.travel===undefined?start:state;
    group.position.x=travel;
    m.power.value=lamps;
    m.sweep.value=sweep;
    for (const {spinning,side} of wheels) spinning.rotation.z=wheelPose(travel,p.r,side);
  }
  const product=assemble(ctx,group,{wheels},{cruise},cruise,[label]);
  product.look.contacts=()=>[
    [group.position.x,0,p.l*.478,p.w*.432,0],
    ...wheels.map(({axle:{position:q}})=>[group.position.x+q.x,q.z,p.r*.58,p.r*.51,0]),
  ];
  return product;
});
