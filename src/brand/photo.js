// A project embeds only the selected crop, re-encoded by a local canvas.
export const surfaces={can:'캔 인쇄면',perfume:'향수 라벨',cosmetic:'크림 뚜껑',phone:'스마트폰 화면'};
export const maxPhotoLength=640000;
export const maxSide=1440;
export const reliefLimit={length:2100000,side:2160};
export const prefix='data:image/webp;base64,';

export function validPhoto(src,large=false) {
  const side=large?reliefLimit.side:maxSide;
  if (typeof src!=='string' || src.length>(large?reliefLimit.length:maxPhotoLength) || !src.startsWith(prefix)) return false;
  const body=src.slice(prefix.length);
  if (body.length<40 || body.length%4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(body)) return false;
  const header=atob(body.slice(0,40));
  const byte=i=>header.charCodeAt(i);
  const uint=(i,n)=>n ? byte(i)+256*uint(i+1,n-1) : 0;
  const bytes=body.length*3/4-(body.endsWith('==')?2:body.endsWith('=')?1:0);
  if (header.slice(0,4)!=='RIFF' || header.slice(8,12)!=='WEBP' || uint(4,4)+8!==bytes) return false;
  let w,h;
  switch (header.slice(12,16)) {
    case 'VP8 ':
      if (uint(23,3)!==0x2a019d) return false;
      w=uint(26,2)&16383; h=uint(28,2)&16383;
      break;
    case 'VP8X':
      if (byte(20)&2) return false;
      w=uint(24,3)+1; h=uint(27,3)+1;
      break;
    case 'VP8L':
      if (byte(20)!==47) return false;
      w=(uint(21,2)&16383)+1; h=((uint(21,4)>>>14)&16383)+1;
      break;
    default:return false;
  }
  return w>0 && h>0 && w<=side && h<=side;
}

export function photoBox(box,w,h) {
  const ratio=Math.min(box.width/w,box.height/h);
  const width=w*ratio,height=h*ratio;
  return {x:box.x+(box.width-width)/2,y:box.y+(box.height-height)/2,width,height};
}
export function fitPhoto(g,image,box) {
  const {x,y,width,height}=photoBox(box,image.width,image.height);
  g.drawImage(image,x,y,width,height);
}

export function palette(pixels) {
  const buckets=new Map();
  for(let i=0;i<pixels.length;i+=4){
    if(pixels[i+3]<128) continue;
    const r=pixels[i],g=pixels[i+1],b=pixels[i+2];
    const key=(r>>5)*64+(g>>5)*8+(b>>5);
    const c=buckets.get(key)??[0,0,0,0];
    c[0]+=r;c[1]+=g;c[2]+=b;c[3]++;
    buckets.set(key,c);
  }
  const ranked=[...buckets.values()].map(([r,g,b,n])=>{
    const rgb=[r,g,b].map(v=>Math.round(v/n));
    const max=Math.max(...rgb),min=Math.min(...rgb);
    return {rgb,score:n*(min>235 ? .08 : 1+(max-min)/140)};
  }).sort((a,b)=>b.score-a.score);
  const result=[];
  for(const {rgb} of ranked){
    if(result.every(c=>Math.hypot(...rgb.map((v,i)=>v-c[i]))>56)) result.push(rgb);
    if(result.length===5) break;
  }
  return result.map(rgb=>'#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join(''));
}
