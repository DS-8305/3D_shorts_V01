import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const PI=Math.PI;
export const mesh=(parent,geo,mat,x=0,y=0,z=0)=>{
 const m=new T.Mesh(geo,mat);parent.add(m);m.position.set(x,y,z);return m;
};
// A macroscopic corner radius and two smaller edge radii are independent.
export function billet(w,d,h,r,upper=.04,lower=.06,steps=9,scoop=false){
 const rim=[],positions=[],normals=[],uv=[],indices=[];
 const roundSteps=steps>=12?7:4;
 const add=(shrink,y,n,up)=>rim.push([shrink,y,n,up]);
 for(let j=0;j<=roundSteps;j++){let a=(1-j/roundSteps)*PI/2;
   add(lower*(1-Math.cos(a)),-h/2+lower*(1-Math.sin(a)),Math.cos(a),-Math.sin(a))}
 for(let j=0;j<=roundSteps;j++){let a=j*PI/roundSteps/2;
   add(upper*(1-Math.cos(a)),h/2-upper*(1-Math.sin(a)),Math.cos(a),Math.sin(a))}
 const contour=[];
 for(let i=0;i<4;i++){
    for(let j=0;j<=steps;j++){
      const a=(i+j/steps)*PI/2;
      contour.push([(i===0||i===3?1:-1)*(w/2-r),(i<2?1:-1)*(d/2-r),Math.cos(a),Math.sin(a)]);
    }
    if(scoop&&i===0){for(let k=0;k<=120;k++)contour.push([4.5-k*.075,d/2-r,0,1])}
 }
 const ct=contour.length;
 for(let k=0;k<rim.length;k++){
   let [cut,y,s,up]=rim[k];
   for(let j=0;j<ct;j++){
     let [cx,cz,nx,nz]=contour[j];
     let x=cx+(r-cut)*nx,z=cz+(r-cut)*nz,yy=y;
     if(scoop&&nz===1){
        let a=Math.max(0,Math.min(1,(3.66-Math.abs(x))/.82)),amt=a*a*(3-2*a);
        let top=Math.min(1,Math.max(0,(y-h/2+.27)/.27));
        z-=amt*top*top*.37;
        yy-=amt*top*.013;
        let b=amt*top*2.74;
        const S=s,U=up;
        s=(S-b*U*.32)/Math.hypot(1,b);up=(U+S*b)/Math.hypot(1,b);
     }
     positions.push(x,yy,z);normals.push(nx*s,up,nz*s);uv.push(.5+x/w,.5-z/d);
     s=rim[k][2];up=rim[k][3];
     if(k>0){let a=(k-1)*ct+j,b=(k-1)*ct+(j+1)%ct;indices.push(a,a+ct,b,b,a+ct,b+ct)}
   }
 }
 for(const [last,ny]of [[false,-1],[true,1]]){
   let center=positions.length/3;positions.push(0,ny*h/2,0);normals.push(0,ny,0);uv.push(.5,.5);
   const offset=last?(rim.length-1)*ct:0;
   for(let j=0;j<ct;j++){const a=offset+j,b=offset+(j+1)%ct;indices.push(center,last?b:a,last?a:b)}
 }
 const g=new T.BufferGeometry();g.setIndex(indices);
 for(let [key,arr,size] of [['position',positions,3],['normal',normals,3],['uv',uv,2]])g.setAttribute(key,new T.Float32BufferAttribute(arr,size));
 return g;
}
export const plate=(p,m,x,y,z,w,d,h,r,top=.02,bot=.03,steps=8,scoop=false)=>mesh(p,billet(w,d,h,r,top,bot,steps,scoop),m,x,y,z);
export function flat(p,m,x,y,z,w,d,down=false){
 const q=mesh(p,new T.PlaneGeometry(w,d),m,x,y,z);q.rotation.x=(down?1:-1)*PI/2;return q
}
export function cylinder(p,m,x,y,z,r,h){return mesh(p,new T.CylinderGeometry(r,r,h,64),m,x,y,z)}
export function batch(parent){
 const groups=new Map();
 for(const obj of parent.children){
   if(!obj.isMesh) continue;
   obj.updateMatrix();
   const g=obj.geometry.clone().applyMatrix4(obj.matrix);
   if(!groups.has(obj.material))groups.set(obj.material,[]);
   groups.get(obj.material).push([obj,g])
 }
 for(const [m,items] of groups){
    if(items.length<=1)continue;
    let geos=items.map(q=>q[1]);
    if(geos.some(g=>!g.index))geos=geos.map(g=>g.index?g.toNonIndexed():g);
    const geo=mergeGeometries(geos);
    for(const [obj,g] of items){parent.remove(obj);obj.geometry.dispose();g.dispose()}
    mesh(parent,geo,m);
 }
}
