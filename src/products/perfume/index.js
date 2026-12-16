import * as T from 'three';
import { productDefinition } from '../catalog.js';
import { upright } from '../packaging/index.js';
import { coating } from '../packaging/material.js';
import { bottleSize,buildBottle,stopper } from './glass.js';
import { fragranceLabel } from './label.js';
import { capPose,samplePerfume } from './actions.js';

export const perfume=productDefinition('perfume',(context,options)=>{
  const root=new T.Group(),size=bottleSize(options);
  const {wall,liquid}=buildBottle(root,context,options,size);
  const lid=stopper(root,size,coating(context,'#cb9a55',.96),coating(context,'#251f25',.39));
  const {label,texture}=fragranceLabel(root,context.project.brand,size,context.artwork);
  return upright(context,options,{
    root,anchors:{wall,liquid,lid,detail:label},textures:[texture],
    pose:lift=>capPose(size,lift),animate:(p,a)=>samplePerfume(label,p,a),
  });
});
