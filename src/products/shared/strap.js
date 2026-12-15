import * as T from 'three';
import { mesh } from '../../engine/geometry.js';

// Each half follows a semicircle from a lug, then a straight tail to the
// clasp. Length is measured on the centreline of the exposed band in cm.
export function strapPath(o) {
  const w=o.widthMm/10,h=o.heightMm/10,d=o.depthMm/10;
  const round=o.band!==undefined;
  const lug=h*(round?.568:.497),length=o.bandMm/20;
  const radius=(length-lug)/Math.PI,thickness=round?.265:.285;
  const center=lug+radius+thickness/2;
  return {w,h,d,lug,thickness,length,radius,center,z:radius+d*.16,width:w*(round?.485:.648)};
}

export function section(path,side,distance) {
  const {radius:r,lug,center}=path;
  const a=Math.min(Math.PI,distance/r);
  const tail=Math.max(0,distance-Math.PI*r);
  return {angle:-side*a,y:center+side*(lug+r*Math.sin(a)-tail),z:r*Math.cos(a)};
}

export function linkFrames(path,side) {
  const count=Math.ceil(path.length/.46),pitch=path.length/count;
  return Array.from({length:count},(_,i)=>{
    const from=section(path,side,i*pitch),to=section(path,side,(i+1)*pitch);
    return {from,to,angle:(from.angle+to.angle)/2,y:(from.y+to.y)/2,z:(from.z+to.z)/2,
      length:Math.hypot(to.y-from.y,to.z-from.z)};
  });
}

// Sweep a bevelled cross section along the local normal. No mirrored mesh
// scales are needed on the lower half, and the winding stays outward.
export function buildStrap(parent,path,material,side) {
  const points=[],indices=[],uv=[];
  const {width,thickness,length}=path,bevel=thickness*.36;
  const corners=[];
  for (let i=0;i<4;i++) for (let j=0;j<=5;j++) {
    const angle=(i+j/5)*Math.PI/2;
    corners.push([(i===0||i===3?1:-1)*(width/2-bevel)+bevel*Math.cos(angle),
      (i<2?1:-1)*(thickness/2-bevel)+bevel*Math.sin(angle)]);
  }
  const n=corners.length;
  const steps=84;
  for (let i=0;i<=steps;i++) {
    const {angle,y,z}=section(path,side,length*i/steps);
    for (const [k,[x,t]] of corners.entries()) {
      points.push(x,y-t*Math.sin(angle),z+t*Math.cos(angle));
      uv.push(.5+x/width,i/steps);
      if (!i) continue;
      const a=(i-1)*n+k,b=(i-1)*n+(k+1)%n;
      if (side>0) indices.push(a,a+n,b,b,a+n,b+n);
      else indices.push(a,b,a+n,b,b+n,a+n);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return mesh(parent,g,material);
}

export function bandPoint(path,side,distance,offset=0) {
  const {angle,y,z}=section(path,side,distance);
  return {angle,y:y-offset*Math.sin(angle),z:z+offset*Math.cos(angle)};
}

export function timeSeconds(start) {
  const [h,m,s]=start.split(':').map(Number);
  return h*3600+m*60+s;
}
