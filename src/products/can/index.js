import * as T from 'three';
import { productDefinition } from '../catalog.js';
import { upright } from '../packaging/index.js';
import { coating } from '../packaging/material.js';
import { beverage } from './profile.js';
import { canLabel } from './label.js';
import { dropLayout,addDrops } from './drops.js';

export function decorateCan({root,context,options,r,h},brand,seed) {
  const texture=canLabel(brand,options.color,context.artwork);
  const drops=options.drops==='off'?null:addDrops(root,r,h,dropLayout(seed,context.quality));
  return {texture,drops};
}

export const can=productDefinition('can',(context,options)=>{
  const root=new T.Group(),r=options.widthMm/20,h=options.heightMm/10;
  const {texture,drops}=decorateCan({root,context,options,r,h},context.project.brand,context.project.seed);
  const parts=beverage(root,r,h,{
    label:coating(context,options.color,.07,texture,h),
    silver:coating(context,'#9ba1aa',.89),alloy:coating(context,'#d6e0e8',.91),dark:coating(context,'#141923',.02),
  });
  return upright(context,options,{root,anchors:{...parts,drops},textures:[texture]});
});
