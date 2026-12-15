import * as T from 'three';
import { mesh } from '../../engine/geometry.js';
import { lathe,ring,disc } from '../packaging/shapes.js';

export function canProfile(r,h) {
  // Dome, bearing ring, skirt, side, shoulder, and neck in one continuous lathe.
  return [[0,.096*r],[.39*r,.09*r],[.69*r,.043*r],[.767*r,.009*r],[.786*r,0],
    [.82*r,0],[.844*r,.013*r],[.87*r,.079*r],[.967*r,.14*r],[.997*r,.20*r],[r,.24*r],
    [r,h-.311*r],[.993*r,h-.263*r],[.974*r,h-.215*r],[.904*r,h-.129*r],
    [.885*r,h-.097*r],[.885*r,h-.05*r]];
}

export function beverage(root,r,h,{label,silver,alloy,dark}) {
  const wall=lathe(root,canProfile(r,h),label);
  ring(root,r*.825,.024*r,.018*r,silver);
  const lid=new T.Group();
  root.add(lid);
  lid.position.y=h-.06*r;
  lid.scale.setScalar(r);
  disc(lid,.901,-.012,.045,silver);
  ring(lid,.895,.027,.033,silver);
  ring(lid,.814,.016,.010,dark);
  ring(lid,.701,.013,.006,silver);
  const opening=disc(lid,.31,.014,.005,dark);
  opening.scale.z=.73; opening.position.z=.368;
  const score=disc(lid,.292,.018,.004,silver);
  score.position.z=opening.position.z; score.scale.z=.71;
  const handle=new T.Shape();
  handle.moveTo(-.158,.061);
  handle.bezierCurveTo(-.271,.665,.271,.665,.158,.061);
  handle.quadraticCurveTo(.151,-.126,0,-.114);
  handle.quadraticCurveTo(-.151,-.126,-.158,.061);
  const hole=new T.Path();
  hole.absellipse(0,.312,.111,.122,0,Math.PI*2,false,0);
  handle.holes.push(hole);
  // A contact line under the stamped tab separates it from the brushed lid.
  const inset=mesh(lid,new T.ShapeGeometry(handle,40),dark,.009,.0135,-.008);
  inset.rotation.x=-Math.PI/2;
  inset.scale.set(1.055,1.04,1);
  const tab=mesh(lid,new T.ExtrudeGeometry(handle,{
    depth:.012,bevelThickness:.003,bevelSize:.006,bevelSegments:4,curveSegments:40,
  }),alloy,0,.026,0);
  tab.rotation.x=-Math.PI/2;
  ring(lid,.071,.04,.008,dark);
  disc(lid,.065,.042,.018,silver);
  return {lid,wall,detail:tab};
}
