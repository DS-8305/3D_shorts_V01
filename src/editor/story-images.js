import { pigmentProfile } from '../brand/pigment.js';
import { detectSubject,removeBackground } from '../brand/subject.js';
import { palette,maxSide } from '../brand/photo.js';
import { openImage } from './photo-panel.js';
import { cropPhoto } from './photo-crop.js';

const canvas=(width,height)=>Object.assign(document.createElement('canvas'),{width,height});
const whole=c=>({x:0,y:0,w:c.width,h:c.height});
const scaled=(v,k)=>Math.max(1,Math.round(v*k));

export async function importPhoto(file) {
  const image=await openImage(file);
  try {
    // A reduced full-page screenshot would lose print and details permanently.
    // Keep the decoded source for native crops, never a page-sized GPU canvas.
    if(image.height>image.width*2.6) {
      const item={source:image,rect:whole(image),page:true,mode:'original',tolerance:62,caption:''};
      processPhoto(item);
      return item;
    }
    const scale=Math.min(1,2600/Math.max(image.width,image.height));
    const source=canvas(scaled(image.width,scale),scaled(image.height,scale));
    const g=source.getContext('2d');
    g.imageSmoothingQuality='high';
    g.drawImage(image,0,0,source.width,source.height);
    const item={source,rect:whole(source),mode:'auto',tolerance:62,caption:''};
    processPhoto(item,true);
    return item;
  } finally {URL.revokeObjectURL(image.src);}
}

// Keep tall detail-page screenshots legible without retaining them as video assets.
export function* pageTiles(image) {
  const k=Math.min(1,1800/image.width,15000/image.height);
  const width=scaled(image.width,k),height=scaled(image.height,k);
  const count=Math.ceil(height/2000);
  for(let i=0;i<count;i++){
    const y=Math.max(0,Math.floor(i*height/count)-50);
    const end=Math.min(height,Math.ceil((i+1)*height/count)+50);
    const c=canvas(width,end-y);
    c.getContext('2d').drawImage(image,0,-y,width,height);
    yield {canvas:c,index:i+1,count};
  }
}

export function readRaster(source){
  const k=Math.min(1,2200/Math.max(source.width,source.height));
  const c=canvas(scaled(source.width,k),scaled(source.height,k));
  const g=c.getContext('2d');
  g.fillStyle='white';g.fillRect(0,0,c.width,c.height);
  g.drawImage(source,0,0,c.width,c.height);
  const jpeg=c.toDataURL('image/jpeg',.9).split(',')[1];
  return jpeg.length<=3600000 ? jpeg : c.toDataURL('image/jpeg',.65).split(',')[1];
}

export function processPhoto(item,autoTune=false) {
  const {source,rect:{x,y,w,h},tolerance}=item;
  const k=Math.min(1,maxSide/Math.max(w,h));
  const c=canvas(scaled(w,k),scaled(h,k));
  const g=c.getContext('2d');
  g.drawImage(source,x,y,w,h,0,0,c.width,c.height);
  const bitmap=g.getImageData(0,0,c.width,c.height);
  let subject=detectSubject(bitmap,tolerance);
  if(autoTune && subject.ok && !subject.alpha) {
    // A low fill fraction can signal a dark body lost against the backdrop.
    // Accept a gentler matte only if it adds coherent area without a large shift.
    const {box,ratio,occupancy}=subject;
    const level=ratio>1.8?44:38;
    if(occupancy<.65 || (ratio>1.18 && occupancy>.8)) {
      const alt=detectSubject(bitmap,level);
      if(alt.ok && Math.abs(alt.box.x-box.x)<box.width*.2 && Math.abs(alt.box.y-box.y)<box.height*.25 &&
          alt.box.height<box.height*1.6 && alt.box.width<box.width*1.35 &&
          (alt.occupancy>occupancy+.065 || (alt.occupancy>.82 && alt.box.height>box.height*1.2))) {
        subject=alt;
        item.tolerance=level;
      }
    }
    // A short strip under a solid base is often a reflection. Never erase
    // more than a small lower margin, and keep an uncertain outline intact.
    if(subject.stripes[8]-subject.stripes[9]>.15 && subject.occupancy>.72) {
      const alt=detectSubject(bitmap,74);
      if(alt.ok && Math.abs(alt.box.y-box.y)<box.height*.025 && alt.box.width>box.width*.92 &&
          alt.box.height>box.height*.88 && alt.box.height<box.height*.97 &&
          alt.occupancy>=occupancy && alt.stripes[9]>subject.stripes[9]+.06) {
        subject=alt;
        item.tolerance=74;
      }
    }
    if(Math.min(subject.stripes[0],subject.stripes[9])<.035) item.mode='trim';
  }
  const pigment=pigmentProfile(bitmap);
  // In a composed photo the cap and applicator can be disconnected from the
  // tint. Preserve the entire composition unless the user asks for a matte.
  if(autoTune && pigment?.tube) item.mode='original';
  const mode=item.mode;
  let rect=whole(c);
  let masked=false;
  if(subject.ok){
    const {box,ratio,occupancy,stripes}=subject;
    item.shape={ok:true,box,ratio,occupancy,stripes};
    const pixels=removeBackground(bitmap,subject);
    const pad=Math.floor(Math.min(box.width,box.height)*.04);
    const left=Math.max(0,box.x-pad),top=Math.max(0,box.y-pad);
    if(mode!=='original') {
      rect={x:left,y:top,w:Math.min(c.width,box.x+box.width+pad)-left,h:Math.min(c.height,box.y+box.height+pad)-top};
      if(mode==='auto') {
        bitmap.data.set(pixels);g.putImageData(bitmap,0,0);
        masked=true;
      }
    }
    const steps=Math.max(1,Math.floor(pixels.length/4/12000)),sample=[];
    for(let i=0;i<pixels.length;i+=4*steps) if(pixels[i+3]>127) sample.push(pixels[i],pixels[i+1],pixels[i+2],pixels[i+3]);
    item.colors=palette(sample);
  } else {
    item.shape={ok:false};
    const thumb=canvas(72,72),small=thumb.getContext('2d');
    small.drawImage(c,0,0,72,72);
    item.colors=palette(small.getImageData(0,0,72,72).data);
  }
  if(pigment) item.shape.pigment=pigment;
  if(!item.colors.length) throw Error('선택한 영역에서 상품을 찾지 못했습니다. 다른 영역을 선택하세요.');
  // Keep the transform to the uncompressed input for colour picking.
  item.sampleRect={x:x+rect.x*w/c.width,y:y+rect.y*h/c.height,w:rect.w*w/c.width,h:rect.h*h/c.height};
  item.src=cropPhoto(c,rect);
  item.masked=masked;
  item.info=mode==='original'?'배경 유지':!subject.ok?'경계가 불분명해 배경 유지':masked?'배경 제거':'제품 영역 자름';
}
