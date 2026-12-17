import { brushMask } from './retouch.js';
import { fieldSize,alphaBox,cropDepth,decodeBytes,encodeBytes,refineMask } from '../brand/view.js';
import { detectSubject,removeBackground } from '../brand/subject.js';
import { reliefLimit } from '../brand/photo.js';
import { cropPhoto } from './photo-crop.js';

function raster({source,rect:{x,y,w,h}},network=false) {
  const k=Math.min(1,reliefLimit.side/Math.max(w,h));
  const c=document.createElement('canvas');
  c.width=network?1024:Math.max(1,Math.round(w*k));
  c.height=network?1024:Math.max(1,Math.round(h*k));
  const g=c.getContext('2d',{willReadFrequently:true});
  g.imageSmoothingQuality='high';
  if(network){ g.fillStyle='#fff';g.fillRect(0,0,1024,1024); }
  g.drawImage(source,x,y,w,h,0,0,c.width,c.height);
  return {c,g,image:g.getImageData(0,0,c.width,c.height)};
}

export async function inferView(item,token,skip) {
  if(!token || (item.page && item.rect.h>item.rect.w*3)) return;
  const {data}=raster(item,true).image;
  const bytes=new Uint8Array(1024*1024*3);
  for(let i=0,j=0;i<data.length;i+=4) {
    bytes[j++]=data[i];bytes[j++]=data[i+1];bytes[j++]=data[i+2];
  }
  const response=await fetch('/api/vision',{method:'POST',signal:AbortSignal.any([skip,AbortSignal.timeout(110000)]),
    headers:{'Content-Type':'application/json','X-Studio-Token':token},
    body:JSON.stringify({rgb:encodeBytes(bytes)})});
  if(!response.ok) throw Error('사진 분석 불가');
  const {matte,range,turn}=await response.json();
  return {turn,matte:decodeBytes(matte),range:decodeBytes(range)};
}

export function buildView(item,editing=false) {
  const {c,g,image}=raster(item);
  const {width,height,data}=image;
  let clear=0;
  for(let i=3;i<data.length;i+=4) if(data[i]<24) clear++;
  const native=clear>width*height*.01;
  const {vision,tolerance}=item;
  let mode=item.viewMode??(native?'original':vision?'smart':item.page||item.mode==='original'?'original':'auto');
  let cut=native,info=native?'원본 투명도':'배경 유지';
  if(mode==='smart'){
    const alpha=vision && refineMask(image,vision.matte,tolerance);
    if(alpha) {
      for(let i=0;i<alpha.length;i++) data[i*4+3]=alpha[i];
      info='AI 배경 제거';
      cut=true;
    } else mode='auto';
  }
  let crop;
  if(mode==='auto'||mode==='trim') {
    const found=detectSubject(image,tolerance);
    if(found.ok) {
      const isolated=removeBackground(image,found);
      crop=alphaBox({data:isolated,width,height});
      if(mode==='auto') {data.set(isolated);cut=true;info='윤곽 추출';}
      else info='제품 영역 자름';
    }
  }
  g.putImageData(image,0,0);
  if(editing || item.strokes?.length){
    const original=raster(item).c;
    if(editing) return [original,c,item.strokes];
    brushMask(g,original,item.strokes);
    crop=alphaBox(g.getImageData(0,0,width,height));
    if(!crop) throw Error('남아 있는 제품 영역이 없습니다.');
    info='윤곽 직접 보정';
    cut=true;
  }
  crop??=cut && mode!=='original'?alphaBox(image):null;
  crop??={x:0,y:0,w:width,h:height};
  const {x,y,w,h}=item.rect;
  const sampleRect={x:x+crop.x*w/width,y:y+crop.y*h/height,w:crop.w*w/width,h:crop.h*h/height};
  let depth;
  if(vision) depth=cropDepth(vision.range,crop,width,height);
  else if(item.savedDepth) {
    depth=cropDepth(decodeBytes(item.savedDepth),sampleRect,item.source.width,item.source.height,fieldSize);
  }
  return {src:cropPhoto(c,crop,true),sampleRect,depth,mode,info,cut};
}

export async function inferSolid(image,token,signal){
  const side=512;
  const c=Object.assign(document.createElement('canvas'),{width:side,height:side});
  const g=c.getContext('2d',{willReadFrequently:true});
  const scale=side*.88/Math.max(image.width,image.height);
  const w=image.width*scale,h=image.height*scale;
  g.imageSmoothingQuality='high';
  g.drawImage(image,(side-w)/2,(side-h)/2,w,h);
  let raster=g.getImageData(0,0,side,side);
  const box=alphaBox(raster);
  if(!box) throw Error('제품이 보이는 영역을 선택하세요.');
  // Native transparent images may be padded or off-centre. Normalize only
  // the inference input. The original image remains the project texture.
  const zoom=side*.88/Math.max(box.w,box.h);
  if(zoom>1.1 || Math.abs(box.x+box.w/2-side/2)>16 || Math.abs(box.y+box.h/2-side/2)>16){
    g.clearRect(0,0,side,side);
    const left=(side-box.w*zoom)/2+((side-w)/2-box.x)*zoom;
    const top=(side-box.h*zoom)/2+((side-h)/2-box.y)*zoom;
    g.drawImage(image,left,top,w*zoom,h*zoom);
    raster=g.getImageData(0,0,side,side);
  }
  const {data}=raster;
  const rgb=new Uint8Array(side*side*3);
  let count=0;
  for(let i=0;i<side*side;i++){
    const alpha=data[i*4+3]/255;
    if(alpha>.45) count++;
    for(let k=0;k<3;k++) rgb[i*3+k]=Math.round(128+(data[i*4+k]-128)*alpha);
  }
  if(count<side*side*.006 || (zoom<=1.1 && count>.99*w*h)){
    throw Error('제품 경계를 확인하세요. 배경을 제거하거나 윤곽을 보정한 뒤 다시 시도하세요.');
  }
  const response=await fetch('/api/reconstruct',{method:'POST',signal:AbortSignal.any([signal,AbortSignal.timeout(180000)]),
    headers:{'Content-Type':'application/json','X-Studio-Token':token},body:JSON.stringify({rgb:encodeBytes(rgb)})});
  if(!response.ok) throw Error(response.status===409?'이전 분석이 끝나면 다시 시도하세요.':
    '360° 생성 실패. 제품 한 개가 보이도록 영역을 조정하고 로컬 3D 모델 설치를 확인하세요. 회전을 끄면 일반 입체화로 진행합니다.');
  return (await response.json()).solid;
}
