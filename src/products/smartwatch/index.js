import * as T from 'three';
import {productDefinition} from '../catalog.js';
import {coating} from '../packaging/material.js';
import {strapPath} from '../shared/strap.js';
import {facePlate,crystal,crownAt,assemble,bandSupport} from '../shared/hardware.js';
import {digitalFace} from './face.js';
import {sportBand} from './band.js';

export const smartwatch=productDefinition('smartwatch',(context,o)=>{
  const root=new T.Group(),p=strapPath(o);
  const {w,h,d,z,center:y}=p;
  const edge=coating(context,o.color,.9),ink=coating(context,'#080d15',.17);
  const straps=sportBand(root,p,context,o.bandColor);
  const crown=crownAt(root,p,edge,ink,h*.193);
  facePlate(root,edge,0,y,z,w,h,d,w*.247,.21);
  facePlate(root,ink,0,y,z+d/2-.024,w-.08,h-.08,.19,w*.241,.082);
  facePlate(root,edge,w/2,y-h*.171,z,.113,h*.294,d*.36,.05,.038);
  facePlate(root,ink,0,y,z-d/2,w*.72,h*.69,.128,w*.253,.042);
  const ui=digitalFace(o,context.project.brand);
  const face=facePlate(root,ui.material,0,y,z+d/2+.081,w-.36,h-.36,.028,w*.196,.009);
  facePlate(root,crystal(context),0,y,z+d/2+.096,w-.16,h-.16,.085,w*.224,.039);
  function illuminate(s) {
    crown.rotation.x=s.crown??0;
    face.userData.time=ui.update(s.t,s.glow??0);
  }
  return assemble(context,root,{crown,face,upper:straps[1],lower:straps[0]},
    {illuminate},illuminate,[ui.texture],bandSupport(p,root));
});
