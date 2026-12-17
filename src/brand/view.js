// A small, fixed UV-aligned field is embedded in the project, never a model
// path. 256² byte samples have exactly two trailing base64 padding characters.
export const fieldSize=256;
export const finishes=['auto','matte','fabric','gloss','metal','glass'];
export const validRange=value=>typeof value==='string' && value.length===87384 &&
  /^[A-Za-z0-9+/]+[AQgw]==$/.test(value);

export function sample(bytes,size,u,v) {
  const x=Math.min(size-1,Math.max(0,u*size-.5)),y=Math.min(size-1,Math.max(0,v*size-.5));
  const i=Math.floor(x),j=Math.floor(y),a=i+j*size,b=i===size-1?a:a+1;
  const n=j===size-1?0:size;
  return ((1-x+i)*bytes[a]+(x-i)*bytes[b])*(1-y+j)+
    ((1-x+i)*bytes[a+n]+(x-i)*bytes[b+n])*(y-j);
}

export function encodeBytes(bytes) {
  let s='';
  for(let i=0;i<bytes.length;i+=8192) s+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(s);
}
export const decodeBytes=text=>Uint8Array.from(atob(text),v=>v.charCodeAt(0));

// Align the network's square output with the final texture crop. Use
// normalized pixel centres, including when the input is very tall or wide.
export function cropDepth(range,{x,y,w,h},width,height,side=518) {
  const out=new Uint8Array(fieldSize**2);
  for(let j=0;j<fieldSize;j++) for(let i=0;i<fieldSize;i++) {
    out[j*fieldSize+i]=Math.round(sample(range,side,
      (x+(i+.5)*w/fieldSize)/width,(y+(j+.5)*h/fieldSize)/height));
  }
  return encodeBytes(out);
}

// Joint upsampling. Nearby matte samples that match the full resolution
// colour are preferred at transitions, without smoothing the RGB artwork.
export function refineMask({data,width:w,height:h},matte,tolerance) {
  const cut=.46+(tolerance-62)*.004;
  const alpha=new Uint8ClampedArray(w*h);
  const r=Math.max(1,Math.round(Math.max(w,h)/430));
  let count=0;
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
    const p=y*w+x,i=p*4;
    let m=sample(matte,1024,(x+.5)/w,(y+.5)/h)/255;
    if(m>.025 && m<.975) {
      let weight=0,total=0;
      for(let dy=-2;dy<=2;dy++) for(let dx=-2;dx<=2;dx++){
        const a=x+dx*r,b=y+dy*r;
        if(a<0||a>=w||b<0||b>=h) continue;
        const j=(a+b*w)*4;
        const d=(data[i]-data[j])**2+(data[i+1]-data[j+1])**2+(data[i+2]-data[j+2])**2;
        const k=1/(1+d/700+.12*(dx*dx+dy*dy));
        total+=k*sample(matte,1024,(a+.5)/w,(b+.5)/h);
        weight+=k;
      }
      m=total/(255*weight);
    }
    alpha[p]=data[i+3]*Math.max(0,Math.min(1,.5+(m-cut)*4.6));
    if(alpha[p]>127) count++;
  }
  if(count<=w*h*.006 || count>=w*h*.975) return null;
  cleanMatte(alpha,w,h,count);
  return alpha;
}

export function alphaBox({data,width,height}) {
  let left=width,top=height,right=-1,bottom=-1;
  for(let y=0;y<height;y++) for(let x=0;x<width;x++){
    if(data[(y*width+x)*4+3]<24) continue;
    left=Math.min(left,x);right=Math.max(right,x);
    top=Math.min(top,y);bottom=Math.max(bottom,y);
  }
  if(right-left<3 || bottom-top<3) return;
  const pad=Math.max(2,Math.round(Math.min(right-left,bottom-top)*.026));
  const x=Math.max(0,left-pad),y=Math.max(0,top-pad);
  return {x,y,w:Math.min(width,right+pad+1)-x,h:Math.min(height,bottom+pad+1)-y};
}

// Clean only the predicted mask. Native alpha and user corrections are
// authoritative. Preserve long thin attachments, large holes and pairs.
export function cleanMatte(alpha,w,h,count) {
  const seen=new Uint8Array(alpha.length),queue=new Uint32Array(alpha.length);
  let n,target;
  function offer(p) {
    if(seen[p] || (alpha[p]>=16)!==target) return;
    seen[p]=1;
    queue[n++]=p;
  }
  // Fill holes first. Otherwise pixels inside removed lettering can be
  // reintroduced as isolated specks, changing the crop and camera framing.
  function scan(foreground) {
    target=foreground;
    seen.fill(0);
    for(let start=0;start<alpha.length;start++){
      if(seen[start] || (alpha[start]>=16)!==target) continue;
      n=0;
      offer(start);
      let x0=w,y0=h,x1=0,y1=0;
      for(let j=0;j<n;j++){
        const p=queue[j],x=p%w,y=Math.floor(p/w);
        x0=Math.min(x0,x);x1=Math.max(x1,x);
        y0=Math.min(y0,y);y1=Math.max(y1,y);
        if(x) offer(p-1);
        if(y) offer(p-w);
        if(x+1<w) offer(p+1);
        if(y+1<h) offer(p+w);
      }
      const outside=x0===0||y0===0||x1===w-1||y1===h-1;
      // A small, sparse component confined to the heading band is often a
      // remaining glyph. Do not apply this threshold to the product body.
      const header=y1<h*.35 && n<(x1-x0+1)*(y1-y0+1)*.72;
      const limit=header?.047:.027;
      if(target ? n<count*limit && Math.max((x1-x0)/w,(y1-y0)/h)<.16 :
          !outside && n<count*.0025) {
        for(let j=0;j<n;j++) alpha[queue[j]]=target?0:255;
      }
    }
  }
  scan(false);
  scan(true);
}
