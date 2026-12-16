import * as T from 'three';
import { productDefinition } from '../catalog.js';
import { coating } from '../packaging/material.js';
import { upright } from '../packaging/index.js';
import { buildBody } from './body.js';
import { displayPanel } from './display.js';

export const phone=productDefinition('phone',(context,options)=>{
  const root=new T.Group(), {texture,material}=displayPanel(context.project,context.artwork);
  const parts=buildBody(root,options,(...args)=>coating(context,...args),material);
  const instance=upright(context,options,{
    root,back:parts.back,roundBase:false,textures:[texture],
    anchors:{lenses:parts.cluster,screen:parts.screen,detail:parts.lenses[0]},
    animate:sample=>{material.uniforms.brightness.value=sample.screen ?? 0;},
  });
  instance.bounds.expandByObject(root,true);
  instance.actions.flip=(angle,screen)=>instance.apply({angle,screen});
  return instance;
});
