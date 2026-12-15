import * as T from 'three';
import {productDefinition} from '../catalog.js';
import {coating} from '../packaging/material.js';
import {print} from '../packaging/label.js';
import {assemble,mapMaterial} from '../shared/hardware.js';
import {caseSize,poseCase,budPose} from './hinge.js';
import {buildBud} from './bud.js';
import {buildCase} from './case.js';

export const earbuds=productDefinition('earbuds',(ctx,o)=>{
  const root=new T.Group(),s=caseSize(o);
  const shell=buildCase(root,ctx,s,o),textures=[shell.texture];
  function unit(side,color) {
    const mark=print(384,384,(g,text,w,h)=>{
      g.fillStyle='#0f1827';g.fillRect(0,0,w,h);
      text(side<0?'L':'R',265,203,225,'#e2ebff',600);
    });
    textures.push(mark);
    const bud=buildBud(side,(...args)=>coating(ctx,...args),color,mapMaterial(ctx,mark));
    root.add(bud.root);
    // Scale in the local frame before the independent left/right rotations.
    bud.root.scale.set(s.w,s.h,s.d);
    return bud.root;
  }
  const left=unit(-1,o.leftColor),right=unit(1,o.rightColor);
  function reveal({cover=0,left:l=0,right:r=0}) {
    shell.pivot.rotation.x=poseCase(s,cover).angle;
    shell.led.material.color.set(cover>.02?'#64ffc4':'#76b7fa');
    for (const [side,bud,amount] of [[-1,left,l],[1,right,r]]) {
      const pose=budPose(s,side,amount);
      bud.position.set(pose.x,pose.y,pose.z);
      bud.rotation.set(0,pose.yaw,pose.roll);
    }
  }
  const support=new T.Box3(new T.Vector3(-s.w*.47,0,-s.d*.44),new T.Vector3(s.w*.47,s.h,s.d*.44));
  return assemble(ctx,root,{left,right,lid:shell.lid,pivot:shell.pivot,hinge:shell.barrel,logo:shell.logo},
    {reveal},reveal,textures,support);
});
