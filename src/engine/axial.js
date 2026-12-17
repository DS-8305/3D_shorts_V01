import * as T from 'three';

const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
const median=a=>a.sort((x,y)=>x-y)[a.length>>1];

// Only regularize closed, near-upright rotational solids. The mask alone
// cannot tell a flat carton from a cylinder. Test the predicted cross sections
// on both sides and reject holes, radial outliers and strongly tilted views.
function measure(p,m,image){
  const {width:w,height:h,top,l,r}=m;
  if(h<w*1.1||h<64||w<26) return;
  let miss=0,area=0;
  for(let y=top;y<top+h;y++){
    const t=(y-top+.5)/h,span=r[y]-l[y];
    if(span<=0 || (t>.04 && t<.96 && (span<w*.61||Math.abs(r[y]+l[y]-2*m.left-w)>w*.085))) return;
    for(let x=l[y];x<r[y];x++){
      area++;
      if(image.data[4*(x+image.width*y)+3]<110) miss++;
    }
  }
  if(miss>area*.006) return;
  const slices=Array.from({length:20},()=>[]);
  for(let i=0;i<p.length;i+=3) {
    const band=Math.floor((p[i+1]+.5)*slices.length);
    if(band>1&&band<slices.length-2) slices[band].push(i);
  }
  const ratios=[];
  let good=0;
  for(const slice of slices){
    if(slice.length<60) continue;
    let x0=1,x1=-1,z0=1,z1=-1;
    for(const i of slice) {
      x0=Math.min(x0,p[i]);x1=Math.max(x1,p[i]);
      z0=Math.min(z0,p[i+2]);z1=Math.max(z1,p[i+2]);
    }
    const a=x1-x0,b=z1-z0;
    if(b<a*.78||b>a*1.24) continue;
    let error=0;
    for(const i of slice) {
      const x=(2*p[i]-x0-x1)/a,z=(2*p[i+2]-z0-z1)/b;
      error+=Math.min(1,Math.abs(Math.hypot(x,z)-1));
    }
    if(error/slice.length<.084) good++;
    ratios.push(b/a);
  }
  if(good<12) return;
  return clamp(median(ratios),.94,1.06);
}

// Search for repeated narrow ribs in angular rather than pixel coordinates.
// Adjacent rows must agree on frequency before extending the finish. This
// avoids propagating high-contrast text and highlights to the hidden side.
const samples=128;
const waves=Array.from({length:33},(_,i)=>{
  const theta=j=>(i+9)*2*Math.PI*j/samples;
  return {cycles:8*(i+9),cos:Float32Array.from({length:samples},(_,j)=>Math.cos(theta(j))),
    sin:Float32Array.from({length:samples},(_,j)=>Math.sin(theta(j)))};
});
function frequency(image,y,lo,hi){
  if(hi-lo<75) return 0;
  const mid=(hi+lo-1)/2,r=(hi-lo)/2;
  const value=x=>image.data[(y*image.width+x)*4+1];
  const row=Float32Array.from({length:samples},(_,j)=>{
    const x=mid+r*Math.sin((j+.5-samples/2)*Math.PI/(2*samples));
    const i=Math.floor(x);
    return value(i)*(1+i-x)+value(i+1)*(x-i);
  });
  const contrast=row.map((v,j)=>Math.max(-18,Math.min(18,
    v-.5*(row[Math.max(0,j-3)]+row[Math.min(samples-1,j+3)]))));
  const energy=contrast.reduce((s,v)=>s+v*v,0);
  if(energy<samples*6) return 0;
  let best=.18,period=0;
  for(const {cycles,cos,sin} of waves){
    let x=0,z=0;
    for(let i=0;i<samples;i++) {x+=cos[i]*contrast[i];z+=sin[i]*contrast[i];}
    const score=2*(x*x+z*z)/(energy*samples);
    if(score>best){period=cycles;best=score;}
  }
  return period;
}

function ribBands(freq){
  const out=new Float32Array(freq.length);
  for(let i=0;i<freq.length;i++){
    const group=freq.slice(Math.max(0,i-6),i+7).filter(Boolean);
    if(group.length<6) continue;
    const f=median(group);
    if(group.filter(v=>Math.abs(v-f)<=f*.13).length>=6) out[i]=f;
  }
  // Give each continuous band a single period for seamless motion.
  for(let i=0,end=0;i<out.length;i=end){
    end=i+1;
    if(!out[i]) continue;
    while(end<out.length&&Math.abs(out[end]-out[i])<out[i]*.2) end++;
    out.fill(end-i<6?0:median(out.slice(i,end)),i,end);
  }
  return out;
}

// Preserve the observed profile and sampled neural depth. Carry the material
// around the back using robust row colours, excluding incompatible outliers
// such as contrasting letters. The original artwork stays on the front.
export function regularize(geo,image,m,neural){
  const p=geo.attributes.position.array;
  const ratio=measure(p,m,image);
  if(!ratio) return;
  const levels=m.height,steps=192;
  const pos=[],idx=[],rgb=[],rib=[],freq=[];
  const bands=Array.from({length:40},()=>[[],[],[]]);
  for(let i=0;i<p.length;i+=3){
    const band=bands[clamp(Math.floor((.5-p[i+1])*40),0,39)];
    for(let c=0;c<3;c++) band[c].push(neural[i+c]);
  }
  const inferred=bands.map(b=>b.map(median));
  const typical=[0,1,2].map(c=>median(inferred.map(b=>b[c]).filter(Number.isFinite)));
  const ring=(i,j)=>i*steps+(j+steps)%steps;
  const spans=[];
  for(let y=m.top;y<m.top+levels;y++) spans.push((m.r[y]-m.l[y])/(2*levels));
  for(let row=0;row<levels;row++){
    const t=row/(levels-1),y=m.top+row;
    const radius=(spans[row]*2+(spans[row-1]??spans[row])+(spans[row+1]??spans[row]))/4;
    freq.push(frequency(image,y,m.l[y],m.r[y]));
    const samples=[[],[],[]],selected=[[],[],[]],band=inferred[Math.min(39,Math.floor(t*40))];
    for(let x=m.l[y];x<m.r[y];x++){
      const k=(x+y*image.width)*4;
      if(image.data[k+3]<180) continue;
      const near=typical.every((v,c)=>Math.abs(image.data[k+c]/255-v)<.19);
      for(let c=0;c<3;c++){
        const v=image.data[k+c]/255;
        samples[c].push(v);
        if(near) selected[c].push(v);
      }
    }
    const color=samples.map((v,c)=>{
      const consistent=selected[c].length>v.length*.14 && t>.045 && t<.955;
      const local=median(consistent?selected[c]:v)??band[c]??.5;
      const observed=consistent && Math.abs(local-typical[c])<.08 ? .33*local+.67*typical[c] : local;
      return observed+.17*clamp((band[c]??observed)-observed,-.16,.16);
    });
    for(let j=0;j<steps;j++){
      const a=j*Math.PI*2/steps;
      pos.push(radius*Math.sin(a),.5-t,radius*ratio*Math.cos(a));
      rgb.push(...color);
      if(row){
        const l=ring(row-1,j),r=ring(row-1,j+1),b=ring(row,j),d=ring(row,j+1);
        idx.push(l,b,r,b,d,r);
      }
    }
  }
  for(const i of [0,levels-1]){
    const center=pos.length/3;
    pos.push(0,i?-.5:.5,0);
    rgb.push(...rgb.slice(i*steps*3,i*steps*3+3));
    for(let j=0;j<steps;j++) idx.push(center,ring(i,i?j+1:j),ring(i,i?j:j+1));
  }
  const repeats=ribBands(freq);
  for(const repeat of repeats) for(let j=0;j<steps;j++) rib.push(repeat);
  rib.push(0,0);
  geo.setAttribute('rim',new T.Float32BufferAttribute(rib,1));
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setIndex(idx);
  return new Float32Array(rgb);
}
