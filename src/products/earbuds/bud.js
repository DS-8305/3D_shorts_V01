import * as T from 'three';
import {mesh,batch} from '../../engine/geometry.js';
import {disc,rim,facePlate} from '../shared/hardware.js';

// The centres are mirrored. All surface coordinate systems, winding orders
// and the L/R text UVs stay right handed.
export function buildBud(side,paint,color,markMaterial) {
  const root=new T.Group(),shell=paint(color,.36);
  const ink=paint('#152231',.075),metal=paint('#8797a5',.82);
  const housing=mesh(root,new T.SphereGeometry(1,64,40),shell);
  housing.scale.set(.110,.17,.17);
  const tip=new T.Group();
  root.add(tip);
  tip.position.set(-side*.071,-.012,-.022);
  tip.rotation.y=-side*1.07;
  tip.rotation.x=.27;
  disc(tip,ink,.080,.091,0,0,.026);
  const pad=mesh(tip,new T.SphereGeometry(1,48,30),paint('#828c9d',.06),0,0,.047);
  pad.scale.set(.088,.092,.065);
  disc(tip,ink,.052,.014,0,0,.107);
  rim(tip,metal,.052,.005,.113);
  const grille=new T.Group();
  tip.add(grille);
  for (let i=-3;i<=3;i++) for (let j=-3;j<=3;j++) if (i*i+j*j<=9) {
    disc(grille,metal,.0038,.001,i*.013,j*.013,.115,8);
  }
  batch(grille);
  const stem=facePlate(root,shell,side*.047,-.165,.048,.083,.349,.103,.041,.023);
  facePlate(root,metal,side*.047,-.315,.048,.086,.029,.106,.013,.008);
  facePlate(root,ink,side*.047,-.256,.102,.018,.058,.009,.008,.003);
  const panel=new T.Group();
  root.add(panel);
  panel.position.set(side*.013,.004,.139);
  panel.scale.set(.83,1.27,1);
  disc(panel,metal,.098,.043);
  disc(panel,ink,.089,.015,0,0,.024);
  rim(panel,metal,.085,.003,.032);
  const mark=mesh(panel,new T.CircleGeometry(.078,56),markMaterial,0,0,.033);
  mark.name=side<0?'L':'R';
  return {root,housing,tip,mark,stem};
}
