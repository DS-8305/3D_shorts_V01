import * as T from 'three';
import { billet,mesh } from '../../engine/geometry.js';

export function phoneSize(o) {
  const w=o.widthMm/10,h=o.heightMm/10,d=o.depthMm/10;
  const unit=w/7.4;
  return {w,h,d,unit,corner:o.cornerMm/10,back:d/2+.39*unit,x:w*.22,y:h-w*.28};
}

export function buildBody(root,options,paint,display) {
  const {w,h,d,unit:u,corner,back,x,y}=phoneSize(options);
  function panel(parent,width,height,z,depth,radius,material,x=0,y=h/2,bevel=.02) {
    const part=mesh(parent,billet(width,height,depth,radius,bevel,bevel,16),material,x,y,z);
    part.rotation.x=Math.PI/2;
    return part;
  }
  const metal=paint(options.color,.82), rear=paint(options.color,.22);
  rear.defines={...rear.defines,SHELL:1};
  const bezel=paint('#080d18',.12),silver=paint('#a9c3da',.94);
  const frame=panel(root,w,h,0,d-.10,corner,metal,0,h/2,.096);
  panel(root,w-.08,h-.08,-d/2+.024,.056,corner-.04,rear,0,h/2,.023);
  panel(root,w-.08,h-.08,d/2-.02,.06,corner-.04,bezel,0,h/2,.024);
  const screen=panel(root,w-.32,h-.32,d/2+.019,.018,corner-.16,display,0,h/2,.006);
  panel(root,w*.21,.32,d/2+.038,.024,.16,bezel,0,h-.57,.008);
  for (const [side,v,length] of [[-1,.71,.97],[-1,.62,.97],[1,.65,1.42]]) {
    panel(root,.11,length,0,d*.38,.05,metal,side*w/2,v*h,.035);
  }
  // Camera cluster on a raised island. The rings are real toroids, so
  // highlights and occlusion remain correct in the edge-on shot.
  const cluster=new T.Group();
  root.add(cluster);
  cluster.position.set(x,y,-d/2);
  cluster.scale.setScalar(u);
  panel(cluster,3.48,3.48,-.071,.15,.89,metal,0,0,.055);
  panel(cluster,3.40,3.40,-.152,.03,.86,rear,0,0,.012);
  const disc=(node,r,z,depth,mat,dx=0,dy=0)=>{
    const m=mesh(node,new T.CylinderGeometry(r,r,depth,80),mat,dx,dy,z);
    m.rotation.x=Math.PI/2;
    return m;
  };
  const glass=paint('#0b1731',.45),iris=paint('#234477',.68);
  const lenses=[];
  for (const [dx,dy] of [[.74,.78],[.74,-.78],[-.66,0]]) {
    const lens=new T.Group();
    lens.position.set(dx,dy,-.17);
    cluster.add(lens);
    disc(lens,.708,-.081,.166,metal);
    disc(lens,.657,-.163,.055,bezel);
    mesh(lens,new T.TorusGeometry(.66,.043,14,96),silver,0,0,-.166);
    mesh(lens,new T.TorusGeometry(.50,.016,10,96),iris,0,0,-.191);
    const element=mesh(lens,new T.SphereGeometry(.458,64,28),glass,0,0,-.189);
    element.scale.z=.043;
    disc(lens,.267,-.206,.009,iris);
    disc(lens,.198,-.211,.008,bezel);
    disc(lens,.047,-.216,.003,silver,.112,.11);
    lenses.push(lens);
  }
  disc(cluster,.267,-.18,.05,paint('#fff2cc',.08),-.66,1.03);
  disc(cluster,.19,-.18,.05,bezel,-.66,-1.02);
  root.updateMatrixWorld(true);
  return {lenses,frame,screen,cluster,back};
}
