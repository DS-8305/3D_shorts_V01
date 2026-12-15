import * as T from 'three';
import {mesh} from '../../engine/geometry.js';

export const mix=(a,b,u)=>a+(b-a)*u;
export const smooth=(a,b,t)=>{
  const s=Math.max(0,Math.min(1,(t-a)/(b-a)));
  return s*s*(3-2*s);
};
export const bell=(x,c,w)=>Math.exp(-(((x-c)/w)**2));
export const roundEnd=u=>.5-.5*Math.cos(Math.PI*u);

// Share each vertex between adjacent triangles. Reverse the mirrored side.
export function surface(n,m,point,reverse=false) {
  const pos=[],uv=[],tri=[];
  for (let j=0;j<=m;j++) for (let i=0;i<=n;i++) {
    const u=i/n,v=j/m,p=point(u,v);
    pos.push(p.x,p.y,p.z); uv.push(u,v);
    if (!i||!j) continue;
    const d=j*(n+1)+i,c=d-1,b=d-n-1,a=b-1;
    if (reverse) tri.push(a,c,b,b,c,d);
    else tri.push(a,b,c,b,d,c);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(tri); g.computeVertexNormals();
  return g;
}

export function pipe(group,mat,r,curve,segments=32,sides=8) {
  const path=Array.isArray(curve)?new T.CatmullRomCurve3(curve):curve;
  return mesh(group,new T.TubeGeometry(path,segments,r,sides,false),mat);
}
export const points=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
