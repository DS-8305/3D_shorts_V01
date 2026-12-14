import * as T from 'three';
import {batch,billet,mesh,plate,flat,cylinder} from '../../engine/geometry.js';
import {keyboard} from './keyboard.js';
import { metalFor } from './metal.js';
import {fruit} from './drawing.js';
import {display} from './screen.js';
function io(frame, metal){
 const edge=metal(0x868993,.32,.9,'RING'),dark=metal(0x08090c,.036,1,'BLACK'),wall=metal(0x141418,.24,.86,'BLACK');
 const contact=metal(0xd5bc80,.48,1,'RING'),tongue=metal(0x84858b,.42,1.1,'RING');
 for(let sign of [-1,1]){
   // The deck is cut through by the same rounded profiles. Sleeve and
   // contact geometry sit below its surface, in the local port coordinate system.
   function slot(z,w,h,r,inset,m,y=.812){
     let geo=billet(h,w,.095,r,.012,.013,12);
     let obj=mesh(frame,geo,m,sign*(16-inset-.0475),y,z);
     obj.rotation.z=-sign*Math.PI/2;
     return obj;
   }
   const usb=sign===-1?[-5.57,-3.765]:[-5.46];
   for(let z of usb){
     slot(z,1.36,.64,.203,.205,wall);
     slot(z,1.03,.363,.162,.136,dark);
     slot(z,.772,.098,.041,.070,tongue);
     slot(z,.71,.062,.027,.061,wall);
     for(let j=-5;j<=5;j++)slot(z+.058*j,.024,.018,.008,.057,contact,.840);
   }
   if(sign===-1){
     slot(-8.13,2.32,.604,.201,.14,dark);
     slot(-8.13,1.982,.347,.135,.057,edge);
     slot(-8.13,1.257,.17,.078,.019,dark);
     for(let i=-2;i<=2;i++){
       const pin=mesh(frame,new T.SphereGeometry(.032,24,14),contact,-15.976,.812,-8.13+i*.21);
       pin.scale.set(.57,1,1);
     }
     let z=-1.778;slot(z,.48,.48,.24,.043,wall);slot(z,.404,.404,.202,.033,dark);
     for(const [r,phi,m]of [[.213,.011,edge],[.181,.021,wall],[.143,.009,wall]]){
       mesh(frame,new T.TorusGeometry(r,phi,10,52),m,-15.986,.812,z).rotation.y=-Math.PI/2;
     }
   }else{
     slot(-7.92,1.635,.505,.11,.055,wall);slot(-7.92,1.491,.395,.064,.045,dark);
     slot(-7.92,1.24,.092,.031,.026,edge,.855);
     slot(-2.26,2.89,.225,.066,.055,dark);slot(-2.26,2.612,.057,.024,.045,wall,.769);
   }
 }
}
export function buildBody(scene, U){
 const metal=metalFor(U);
 const chassis=new T.Group(),hinge=new T.Group();
 scene.add(chassis,hinge);
 const shell=metal(0x80848a,.92,.82,'BASE'),frame=metal(0x808494,.82,1),base=metal(0x666b75,.75,.78);
 const dark=metal(0x090b0e,.068,.87,'BLACK'),liner=metal(0x121419,.1,.73,'BLACK'),lid=metal(0x828694,.83,.86,'COVER');
 const logo=metal(0,.9,1,'MARK');logo.side=T.DoubleSide;
 const keylight=metal(0x696c73,.51,.79,'PAD'),rim=metal(0x575d67,.48,.92,'RING');
 plate(chassis,shell,0,.704,0,32,22.2,1.072,1.117,.067,.385,21,true);
 plate(chassis,base,0,.162,0,31.24,21.44,.079,.747,.022,.051,16);
 for(let x of [-12.55,12.55])for(let z of [-8.29,8.29])cylinder(chassis,dark,x,.079,z,1.006,.158);
 plate(chassis,dark,0,1.135,6.135,13.68,8.21,.151,.443,.033,.023,12);
 plate(chassis,rim,0,1.183,6.135,13.478,8.01,.087,.429,.012,.018,16);
 plate(chassis,keylight,0,1.215,6.135,13.386,7.924,.05,.405,.019,.019,16);
 io(chassis,metal);
 const touch=keyboard(chassis,U,metal);
 for(const [w,r,y,z,m] of [[21.6,.24,1.254,-10.64,dark],[20.3,.238,1.291,-10.63,liner]]){
    const rod=cylinder(chassis,m,0,y,z,r,w);rod.rotation.z=Math.PI/2;
 }
 plate(chassis,liner,0,1.252,-10.291,21.5,.42,.113,.107);
 hinge.position.set(0,1.377,-10.82);
 const cz=10.82;
 plate(hinge,lid,0,.173,cz,32,22.2,.347,1.065,.184,.063,24);
 plate(hinge,liner,0,.003,cz,31.79,22.06,.107,1.026,.029,.028,20);
 plate(hinge,dark,0,-.031,cz,31.68,21.952,.059,.987,.018,.023,20);
 // Inlay sits flush with the anodised aluminium. It faces the hinge when closed.
 for(let leaf of [false,true]){
   const s=new T.Shape();fruit(s,leaf);
   const g=new T.ExtrudeGeometry(s,{depth:.11,bevelEnabled:true,bevelSize:.159,bevelThickness:.158,bevelSegments:5,curveSegments:37});
   g.translate(-49,-50,0);g.scale(-.0464,.0464,.0464);g.rotateX(-Math.PI/2);
   mesh(hinge,g,logo,0,.343,cz);
 }
 const panel=display(U);
 const glass=flat(hinge,panel,0,-.0645,cz,31.646,21.92,true);
 glass.renderOrder=2;
 batch(chassis);batch(hinge);
 return {chassis,hinge,touch,panel};
}
