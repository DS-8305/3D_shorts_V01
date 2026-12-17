import * as T from 'three';

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const median=v=>v.sort((a,b)=>a-b)[v.length>>1];

// Fit only straight, long objects with a dense rectangular footprint. Find
// the major axis in the original image, including diagonal pack shots.
function footprint({width,height,data},m,size){
  let xx=0,xy=0,yy=0,X=0,Y=0,count=0;
  const cx=m.left+m.width/2,cy=m.top+m.height/2;
  for(let y=0;y<height;y++) for(let x=0;x<width;x++){
    if(data[4*(x+y*width)+3]<110) continue;
    const a=x+.5-cx,b=cy-y-.5;
    xx+=a*a;xy+=a*b;yy+=b*b;X+=a;Y+=b;count++;
  }
  const angle=.5*Math.atan2(2*(xy-X*Y/count),yy-xx+(X*X-Y*Y)/count);
  const s=Math.sin(angle),c=Math.cos(angle);
  let top=-Infinity,bottom=Infinity,left=Infinity,right=-Infinity;
  const rows=new Map();
  for(let y=0;y<height;y++) for(let x=0;x<width;x++){
    if(data[4*(x+y*width)+3]<110) continue;
    const a=x+.5-cx,b=cy-y-.5;
    const u=a*c-b*s,v=Math.round(a*s+b*c);
    top=Math.max(top,v);bottom=Math.min(bottom,v);
    left=Math.min(left,u);right=Math.max(right,u);
    let row=rows.get(v);
    if(!row) {row={lo:u,hi:u};rows.set(v,row);}
    row.lo=Math.min(row.lo,u-.5);row.hi=Math.max(row.hi,u+.5);
  }
  const h=top-bottom+1,w=right-left+1;
  if(h<90||w<18||h/w<2.3||count<.82*w*h||rows.size!==h) return;
  for(let j=Math.ceil(h*.1);j<h*.9;j++){
    const {lo,hi}=rows.get(top-j);
    if(hi-lo<w*.74) return;
  }
  return {c,s,top,h,w,rows,cx,cy,size};
}

// Read thickness and section shape from the neural volume. A circular
// profile has a smaller normalized radial distance than a square profile.
function sections(p,colors,{s,c,size,w,h,top}){
  const bands=Array.from({length:24},()=>[]);
  for(let k=0;k<p.length;k+=3){
    const v=(top-size*(s*p[k]+c*p[k+1]))/h;
    const i=clamp(Math.floor(v*bands.length),0,bands.length-1);
    bands[i].push([size*(c*p[k]-s*p[k+1]),size*p[k+2],k]);
  }
  const ratios=[],corners=[];
  const samples=bands.map((b,i)=>{
    if(!b.length) return;
    const x=b.map(v=>v[0]),z=b.map(v=>v[1]);
    const bounds=a=>{a.sort((a,b)=>a-b);return [a[Math.floor(.015*a.length)],a[Math.floor(.985*a.length)]];};
    const [l,r]=bounds(x),[back,front]=bounds(z);
    const d=front-back;
    if(i>2 && i<21 && r-l>w*.6 && d>0){
      ratios.push(d/(r-l));
      const lengths=b.map(([u,v])=>Math.hypot((2*u-l-r)/(r-l),(2*v-back-front)/d));
      lengths.sort((a,b)=>a-b);
      corners.push(lengths[Math.floor(lengths.length*.82)]);
    }
    const rgb=[0,1,2].map(a=>median(b.map(v=>colors[v[2]+a])));
    return {d,rgb};
  });
  if(ratios.length<14 || samples.some(b=>!b)) return;
  const depth=median(ratios);
  if(depth<.09||depth>1.85) return;
  const exponent=clamp(2+(median(corners)-1.03)*17,2,9);
  return {depth:clamp(depth,.12,1.22),exponent,samples};
}

export function alignPackage(geo,image,m,colors,glass){
  const size=Math.max(m.width,m.height);
  const shape=footprint(image,m,size);
  if(!shape) return;
  const fit=sections(geo.attributes.position.array,colors,shape);
  if(!fit) return;
  const {depth,exponent,samples}=fit;
  const {s,c,h,w,top,rows,cx,cy}=shape;
  const pos=[],index=[],rgb=[],steps=128;
  const power=x=>Math.sign(x)*Math.pow(Math.abs(x),2/exponent);
  const ring=(i,j)=>steps*i+j%steps;
  function edge(j,key){
    let value=0;
    for(let t=-2;t<=2;t++) value+=rows.get(top-clamp(j+t,0,h-1))[key]*(3-Math.abs(t));
    return value/9;
  }
  const shades=[];
  for(let j=0;j<h;j++){
    const y=top-j,lo=edge(j,'lo'),hi=edge(j,'hi'),r=(hi-lo)/2,mid=(lo+hi)/2;
    const at=j/h*(samples.length-1),i=Math.floor(at),u=at-i;
    const band={d:samples[i].d*(1-u)+samples[i+1].d*u,
      rgb:samples[i].rgb.map((v,ch)=>v*(1-u)+samples[i+1].rgb[ch]*u)};
    const halfDepth=Math.max(.25,Math.min(r*1.3,w/2))*depth*(.88+.12*clamp(band.d/(w*depth),.6,1.3));
    const material=[[],[],[]];
    // Robust local pigment, never project letters from the front to the rear.
    for(let u=mid-r*.52;u<=mid+r*.52;u++){
      const a=clamp(Math.floor(cx+c*u+s*y),0,image.width-1);
      const b=clamp(Math.floor(cy+s*u-c*y),0,image.height-1);
      const k=(a+b*image.width)*4;
      if(image.data[k+3]>128) for(let ch=0;ch<3;ch++) material[ch].push(image.data[k+ch]/255);
    }
    const paint=material.map((values,ch)=>median(values)??band.rgb[ch]);
    const k=glass?.93:.42;
    shades.push({y,r,mid,halfDepth,paint:paint.map((v,ch)=>v*k+band.rgb[ch]*(1-k))});
  }
  for(let j=0;j<h;j++){
    const {y,r,mid,halfDepth}=shades[j];
    const reach=glass?Math.ceil(h*.045):4;
    const reference=[0,1,2].map(ch=>median(shades.slice(Math.max(0,j-3),j+4).map(a=>a.paint[ch])));
    const base=[0,1,2].map(ch=>{
      let sum=0,total=0;
      for(let i=Math.max(0,j-reach);i<Math.min(h,j+reach+1);i++){
        const delta=reference.reduce((d,v,k)=>d+(v-shades[i].paint[k])**2,0);
        const w=(reach+1-Math.abs(j-i))/(1+delta*24);
        sum+=w*shades[i].paint[ch];
        total+=w;
      }
      return sum/total;
    });
    for(let q=0;q<steps;q++){
      const angle=q*2*Math.PI/steps,dx=power(Math.sin(angle)),dz=power(Math.cos(angle));
      const u=mid+dx*r;
      pos.push((u*c+y*s)/size,(y*c-u*s)/size,halfDepth*dz/size);
      // Carry the transparent housing around the inferred core. Thin
      // bright and dark strips at the inner wall keep the edge readable.
      const edge=Math.min(Math.abs(dx),Math.abs(dz))*Math.pow(2,1/exponent);
      const band=(x,width)=>Math.exp(-(((edge-x)/width)**2));
      const rim=glass?clamp((edge-.51)*3.7,0,1):0;
      const light=glass?.29*band(.68,.033)+.17*band(.93,.043)-.26*band(.56,.036)-.32*band(.83,.048):0;
      for(let ch=0;ch<3;ch++){
        const body=base[ch]*(1-rim*.76)+.81*rim*.76;
        rgb.push(clamp(body+light,0,1));
      }
      if(j){
        const a=ring(j-1,q),b=ring(j-1,q+1),e=ring(j,q),f=ring(j,q+1);
        index.push(a,e,b,e,f,b);
      }
    }
  }
  for(const j of [0,h-1]){
    const center=pos.length/3;
    const mid=(edge(j,'lo')+edge(j,'hi'))/2,y=top-j;
    pos.push((mid*c+y*s)/size,(y*c-mid*s)/size,0);
    rgb.push(...rgb.slice(j*steps*3,j*steps*3+3));
    for(let q=0;q<steps;q++) index.push(center,ring(j,j?q+1:q),ring(j,j?q:q+1));
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setIndex(index);
  geo.userData.axis=new T.Vector3(s,c,0);
  return new Float32Array(rgb);
}
