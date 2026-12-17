import * as T from 'three';
import { decodeBytes,fieldSize,sample } from '../brand/view.js';

function smooth(values,mask,w,h,passes) {
  let work=new Float32Array(values.length);
  for(let step=0;step<passes;step++){
    for(let y=1;y<h-1;y++) for(let x=1;x<w-1;x++){
      const p=x+y*w;
      if(!mask[p]) continue;
      let total=values[p]*2,weight=2;
      for(const j of [p-1,p+1,p-w,p+w]) if(mask[j]) {total+=values[j];weight++;}
      work[p]=total/weight;
    }
    [values,work]=[work,values];
  }
  return values;
}

// Chamfer distance to the nearest exterior, including holes and other
// components. No single centreline or symmetry assumption is required.
function distances(mask,w) {
  const d=Float32Array.from(mask,v=>v?1e5:0);
  for(let i=w+1;i<d.length-w-1;i++) if(mask[i]) {
    d[i]=Math.min(d[i-1]+1,d[i-w]+1,d[i-w-1]+Math.SQRT2,d[i-w+1]+Math.SQRT2);
  }
  for(let i=d.length-w-2;i>w;i--) if(mask[i]) {
    d[i]=Math.min(d[i],d[i+1]+1,d[i+w]+1,d[i+w-1]+Math.SQRT2,d[i+w+1]+Math.SQRT2);
  }
  return d;
}

const clamp=v=>Math.max(0,Math.min(1,v));

// Input is a downsampled colour raster. The render texture stays at its
// original resolution. Use only foreground percentiles to calibrate depth.
export function reliefGeometry({width,height,data},{amount,depth}) {
  const w=width+2,h=height+2,n=w*h,scale=Math.max(width,height);
  const mask=new Uint8Array(n),alpha=new Float32Array(n),values=new Float32Array(n);
  const field=depth && decodeBytes(depth);
  const samples=[];
  let count=0,left=w,right=0,top=h,bottom=0;
  for(let y=1;y<h-1;y++) for(let x=1;x<w-1;x++){
    const p=x+y*w;
    alpha[p]=data[((y-1)*width+x-1)*4+3]/255;
    if(alpha[p]<.17) continue;
    mask[p]=1;
    left=Math.min(left,x);right=Math.max(right,x);
    top=Math.min(top,y);bottom=Math.max(bottom,y);
    count++;
    if(field) {
      values[p]=sample(field,fieldSize,(x-.5)/width,(y-.5)/height);
      samples.push(values[p]);
    }
  }
  if(!count) throw Error('제품 영역이 비어 있습니다. 배경 감도를 낮추세요.');
  samples.sort((a,b)=>a-b);
  const lo=samples[Math.floor(count*.035)],span=samples[Math.floor(count*.975)]-lo;
  const inferred=span>9;
  const full=count>.985*width*height;
  const d=distances(mask,w);
  let radius=1;
  for(const r of d) radius=Math.max(radius,r);
  const z=new Float32Array(n);
  const thickness=amount/60*Math.min(.24,Math.min(width,height)/scale*.36);
  const roundness=full?0:inferred?.32:1;
  for(let p=w;p<n-w;p++) if(mask[p]) {
    const t=clamp((d[p]-.5)/radius);
    const bulge=Math.sqrt(t*(2-t));
    const range=inferred?clamp((values[p]-lo)/span):.5;
    z[p]=thickness*((range-.5)*(1-roundness)*(full?.65:1.05)+roundness*(bulge-.5));
  }
  // A matte pixel can land on the background side of a depth discontinuity.
  // Propagate inner depths outwards before smoothing to avoid serrated rims.
  for(let ring=3;ring>=1;ring--) {
    for(let p=w+1;p<n-w-1;p++) if(mask[p] && Math.floor(d[p])===ring) {
      let sum=0,k=0;
      for(const j of [p-1,p+1,p+w,p-w,p-w-1,p-w+1,p+w-1,p+w+1]){
        if(d[j]>d[p]+.25) {sum+=z[j];k++;}
      }
      if(k) z[p]=sum/k;
    }
  }
  const front=smooth(z,mask,w,h,9);

  // Topologically shared front/back vertices. Clip each triangle against
  // the alpha contour and close every cut edge with an inward-coloured wall.
  const pos=[],uv=[],side=[],pigment=[],indices=[],crossings=new Map();
  const ids=new Int32Array(n).fill(-1);
  const cx=(left+right)/2,cy=(top+bottom)/2;
  function vertex(x,y,p,rim) {
    const i=pos.length/3,a=(x-cx)/scale,b=(cy-y)/scale;
    const face=front[p];
    const reach=thickness*(.18+.50*Math.sqrt(d[p]/radius));
    pos.push(a,b,face,a,b,face-reach);
    const s=clamp((x-.5)/width),t=1-clamp((y-.5)/height);
    uv.push(s,t,(p%w-.5)/width,1-(Math.floor(p/w)-.5)/height);
    // Interpolate actual interior RGB across the wall. Extrapolating UVs
    // into transparent texels would make the side disappear at oblique views.
    let red=0,green=0,blue=0,weight=0;
    if(rim) {
      for(let j=-2;j<=2;j++) for(let i=-2;i<=2;i++) {
        const u=p%w+i,v=Math.floor(p/w)+j;
        if(u<1||v<1||u>width||v>height) continue;
        const q=u+v*w,k=4*((v-1)*width+u-1);
        const a=alpha[q]**2/(1+i*i+j*j);
        red+=a*data[k];green+=a*data[k+1];blue+=a*data[k+2];weight+=255*a;
      }
    }
    weight=weight||1;
    const valid=rim?1:0;
    pigment.push(red/weight,green/weight,blue/weight,valid,red/weight,green/weight,blue/weight,valid);
    side.push(0,1);
    return i;
  }
  for(let i=w;i<n-w;i++) if(mask[i]) ids[i]=vertex(i%w,Math.floor(i/w),i,false);
  function edge(a,b) {
    const key=a*n+b;
    if(crossings.has(key)) return crossings.get(key);
    const t=Math.max(.04,clamp((alpha[a]-.28)/(alpha[a]-alpha[b])));
    const x=a%w+(b%w-a%w)*t,y=Math.floor(a/w)+(Math.floor(b/w)-Math.floor(a/w))*t;
    const i=vertex(x,y,a,true);
    crossings.set(key,i);
    return i;
  }
  function faces(a,b,c) { indices.push(a,b,c,a+1,c+1,b+1); }
  function wall(a,b) { indices.push(b,a,a+1,b,a+1,b+1); }
  function triangle(a,b,c){
    const total=mask[a]+mask[b]+mask[c];
    if(!total) return;
    if(total===3) return faces(ids[a],ids[b],ids[c]);
    // Rotate so that a is the lone inside (or lone outside) point.
    if(mask[a]===mask[b]) [a,b,c]=[c,a,b];
    else if(mask[a]===mask[c]) [a,b,c]=[b,c,a];
    if(total===1){
      const u=edge(a,b),v=edge(a,c);
      faces(ids[a],u,v);
      wall(u,v);
    } else {
      const u=edge(b,a),v=edge(c,a);
      faces(u,ids[b],ids[c]);faces(u,ids[c],v);
      wall(v,u);
    }
  }
  for(let y=0;y<h-1;y++) for(let p=y*w;p<y*w+w-1;p++){
    triangle(p,p+w,p+1);triangle(p+1,p+w,p+w+1);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('rim',new T.Float32BufferAttribute(side,1));
  geo.setAttribute('edgeColor',new T.Float32BufferAttribute(pigment,4));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  // Pick textured, interior focus points. Keep macro shots on real parts
  // even for a ring, a pair of objects or a handle instead of empty space.
  const anchors=[.29,.71,.50].map(target=>{
    let best=-1e9,id=0;
    for(let p=w;p<n-w;p++) if(mask[p]){
      const x=p%w,y=Math.floor(p/w),k=4*((y-1)*width+x-1);
      const row=(y-top)/Math.max(1,bottom-top),col=(x-left)/Math.max(1,right-left);
      const contrast=Math.min(1,Math.abs(data[k]-data[k-4]||0)/55);
      const score=Math.min(1,d[p]/radius*2)*.53+contrast*.1-
        (row-target)**2*3-(col-.5)**2*2;
      if(score>best){best=score;id=ids[p];}
    }
    return new T.Vector3().fromBufferAttribute(geo.attributes.position,id);
  });
  geo.userData={full,anchors,inferred,count};
  return geo;
}
