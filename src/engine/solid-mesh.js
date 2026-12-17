import { alignPackage } from './long-axis.js';
import { regularize } from './axial.js';
import * as T from 'three';
import { unpackSurface } from '../brand/solid.js';

const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));

// Smooth the sampled isosurface without rounding the whole model down.
// Each directed edge contributes once per triangle, no joins across gaps.
function smooth(positions,indices){
  const sums=new Float32Array(positions.length),degree=new Uint16Array(positions.length/3);
  for(const i of indices) degree[i]++;
  function pass(amount){
    sums.fill(0);
    for(let i=0;i<indices.length;i++){
      const p=indices[i]*3,q=indices[i%3===2?i-2:i+1]*3;
      sums[p]+=positions[q];sums[p+1]+=positions[q+1];sums[p+2]+=positions[q+2];
    }
    for(let i=0;i<positions.length;i++) positions[i]+=amount*(sums[i]/degree[Math.floor(i/3)]-positions[i]);
  }
  for(let k=0;k<5;k++){pass(.61);pass(-.42);}
}

function matte({width:w,height:h,data}){
  const l=new Float32Array(h).fill(w),r=new Float32Array(h);
  let top=h,bottom=-1,left=w,right=0;
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) if(data[4*(x+y*w)+3]>110){
    l[y]=Math.min(l[y],x);r[y]=Math.max(r[y],x+1);
    left=Math.min(x,left);right=Math.max(x+1,right);
    top=Math.min(y,top);bottom=Math.max(bottom,y+1);
  }
  if(bottom<=top||right<=left) throw Error('제품 영역을 다시 선택하세요.');
  return {l,r,top,left,width:right-left,height:bottom-top};
}

// Rasterize the reference depth of the mesh itself. An occluded part (for
// example the inside of a watch strap) must never inherit print from the dial.
function visibility(p,uv,indices){
  const side=384,depth=new Float32Array(side**2).fill(-Infinity);
  const xy=uv.map(v=>v*(side-1));
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2];
    const x0=xy[2*a],y0=xy[2*a+1],x1=xy[2*b],y1=xy[2*b+1],x2=xy[2*c],y2=xy[2*c+1];
    const ux=x1-x0,uy=y1-y0,vx=x2-x0,vy=y2-y0,det=ux*vy-uy*vx;
    if(det<=1e-7) continue;
    const left=Math.ceil(Math.min(x0,x1,x2)),right=Math.max(x0,x1,x2);
    const bottom=Math.ceil(Math.min(y0,y1,y2)),top=Math.max(y0,y1,y2);
    for(let y=bottom;y<=top;y++) for(let x=left;x<=right;x++){
      const u=((x-x0)*vy-(y-y0)*vx)/det,v=((y-y0)*ux-(x-x0)*uy)/det;
      if(u<0||v<0||u+v>1) continue;
      const j=x+y*side;
      depth[j]=Math.max(depth[j],(1-u-v)*p[3*a+2]+u*p[3*b+2]+v*p[3*c+2]);
    }
  }
  const weight=new Float32Array(p.length/3);
  for(let i=0;i<weight.length;i++){
    const x=Math.round(xy[2*i]),y=Math.round(xy[2*i+1]);
    const gap=depth[x+y*side]-p[3*i+2];
    weight[i]=clamp(1.6-gap/.018);
  }
  return weight;
}

export function solidGeometry(image,{solid,amount,finish}){
  const surface=unpackSurface(solid);
  smooth(surface.positions,surface.indices);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(surface.positions,3));
  geo.setIndex(new T.BufferAttribute(surface.indices,1));
  geo.center();
  const extent=geo.boundingBox.getSize(new T.Vector3());
  const m=matte(image),size=Math.max(m.width,m.height);
  const sx=m.width/(size*extent.x),sy=m.height/(size*extent.y);
  geo.scale(sx,sy,Math.sqrt(sx*sy));
  const axial=regularize(geo,image,m,surface.colors);
  const profile=axial??alignPackage(geo,image,m,surface.colors,finish==='glass');
  const attr=geo.attributes.position,p=attr.array,colors=profile??surface.colors;
  const uv=new Float32Array(attr.count*2);
  for(let i=0;i<attr.count;i++){
    uv[2*i]=clamp((m.left+m.width/2+p[i*3]*size)/image.width);
    uv[2*i+1]=clamp(1-(m.top+m.height/2-p[i*3+1]*size)/image.height);
  }
  geo.computeVertexNormals();
  const weight=axial?null:visibility(p,uv,geo.index.array),normals=geo.attributes.normal.array;
  const color=new Float32Array(attr.count*4);
  const diff=[0,0,0];
  let total=0;
  for(let i=0;i<attr.count;i++){
    const k=3*i,ix=clamp(Math.floor(uv[i*2]*image.width),0,image.width-1);
    const iy=clamp(Math.floor((1-uv[i*2+1])*image.height),0,image.height-1);
    const j=(iy*image.width+ix)*4;
    const cosine=axial?p[k+2]/Math.max(.0001,Math.hypot(p[k],p[k+2])):0;
    const w=axial?clamp((cosine-.06)*2.4):weight[i]*clamp((normals[k+2]+.02)*3.2);
    color[i*4+3]=w;
    if(profile||w<.95||image.data[j+3]<230) continue;
    for(let c=0;c<3;c++) diff[c]+=clamp(image.data[j+c]/255-colors[k+c],-.20,.20);
    total++;
  }
  // A restrained white-balance adjustment, never copy source text to the back.
  for(let i=0;i<attr.count;i++) for(let c=0;c<3;c++){
    color[i*4+c]=clamp(colors[i*3+c]+diff[c]*.82/Math.max(1,total));
  }
  geo.setAttribute('uv',new T.BufferAttribute(uv,2));
  geo.setAttribute('edgeColor',new T.BufferAttribute(color,4));
  if(!axial) geo.setAttribute('rim',new T.BufferAttribute(new Float32Array(attr.count),1));
  geo.scale(1,1,Math.max(.25,amount/60));
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  const {x:s,y:c}=geo.userData.axis??{x:0,y:1};
  let radius=0,halfHeight=0;
  for(let i=0;i<attr.count;i++){
    const x=p[i*3],y=p[i*3+1],h=s*x+c*y,r=Math.hypot(c*x-s*y,p[3*i+2]);
    radius=Math.max(radius,Math.abs(s*h)+Math.abs(c)*r);
    halfHeight=Math.max(halfHeight,Math.abs(c*h)+Math.abs(s)*r);
  }
  const anchors=[.28,.72,.50].map(row=>{
    let best=-Infinity,index=0;
    for(let i=0;i<attr.count;i++){
      const d=(uv[2*i]-.5)**2+(uv[2*i+1]-1+row)**2;
      const score=color[4*i+3]*.20-d+.035*normals[i*3+2];
      if(score>best){best=score;index=i;}
    }
    return new T.Vector3().fromBufferAttribute(attr,index);
  });
  geo.userData={...geo.userData,full:false,anchors,radius,halfHeight,axial:!!axial};
  return geo;
}
