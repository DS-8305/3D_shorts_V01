import { createTint } from './tint.js';
import * as T from 'three';
import { productDefinition } from '../catalog.js';
import { mesh } from '../../engine/geometry.js';
import { upright } from '../packaging/index.js';
import { lathe,ring,creamSurface } from '../packaging/shapes.js';
import { jarSize,lidPose,sampleCosmetic } from './actions.js';
import { jarMaterials } from './materials.js';
import { jarLabel } from './label.js';

export const cosmetic=productDefinition('cosmetic',(context,options)=>{
  if(options.container==='tint') return createTint(context,options);
  const root=new T.Group(),size=jarSize(options);
  const {radius:r,shoulder:s,neckRadius:n,lidInner:i,h}=size;
  const {side,top}=jarLabel(context.project.brand,options.color,context.artwork);
  const mat=jarMaterials(context,options,side,top,s);
  lathe(root,[[0,.004*h],[r*.82,0],[r*.93,.006*h],[r*.98,.024*h],[r,h*.06],[r,s-h*.03],
    [r*.99,s-h*.009],[r*.976,s],[n,s],[n,s+.076*h],[r*.777,s+.076*h],[r*.777,s-.04*h]],mat.label);
  const helix=[];
  for (let k=0;k<=240;k++) {
    const a=k/240*Math.PI*3.7;
    helix.push(new T.Vector3(n*Math.cos(a),s+h*(.017+.047*k/240),n*Math.sin(a)));
  }
  mesh(root,new T.TubeGeometry(new T.CatmullRomCurve3(helix),200,.009*h,9),mat.band);
  const swirl=mesh(root,creamSurface(r*.78,s),mat.cream);
  swirl.scale.y=h/6.7;
  swirl.position.y=s*(1-swirl.scale.y);
  const lid=new T.Group();
  root.add(lid);
  const cap=h-lidPose(size,0).y;
  lathe(lid,[[0,.14*h],[i,.14*h],[i,0],[r*.976,0],[r,.014*h],[r,cap-.039*h],
    [r*.99,cap-.016*h],[r*.957,cap-.003*h],[r*.91,cap],[0,cap]],mat.paint);
  lathe(lid,[[r*.992,.012*h],[r*1.001,.016*h],[r*1.001,.048*h],[r*.998,.052*h]],mat.band);
  const mark=mesh(lid,new T.CircleGeometry(r*.906,144),mat.lid,0,cap+.003,0);
  mark.rotation.x=-Math.PI/2;
  return upright(context,options,{
    root,anchors:{lid,detail:swirl,mark},pose:lift=>lidPose(size,lift),
    animate:p=>sampleCosmetic(swirl,p),textures:[side,top],
  });
});
