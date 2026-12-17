import { maxPhotoLength,maxSide,validPhoto,reliefLimit } from '../brand/photo.js';

const el=id=>document.getElementById(id);

export function cropPhoto(image,rect,large=false) {
  const {x,y,w,h}=rect;
  const canvas=document.createElement('canvas');
  const g=canvas.getContext('2d');
  let scale=Math.min(1,(large?reliefLimit.side:maxSide)/Math.max(w,h));
  for (let i=0;i<6;i++,scale*=.77) {
    canvas.width=Math.max(1,Math.round(w*scale));
    canvas.height=Math.max(1,Math.round(h*scale));
    g.imageSmoothingQuality='high';
    g.drawImage(image,x,y,w,h,0,0,canvas.width,canvas.height);
    const src=canvas.toDataURL('image/webp',large?.987:.93);
    if (src.length<=(large?reliefLimit.length:maxPhotoLength) && validPhoto(src,large)) return src;
  }
  throw Error('선택 영역을 줄이거나 다른 사진을 선택하세요.');
}

export function bindCrop() {
  const viewport=el('cropViewport'),frame=el('cropFrame'),image=el('cropImage');
  const fields=['cropX','cropY','cropW','cropH'].map(el);
  let width,height,origin;
  const zoom=el('cropZoom');
  function zoomToFit(fit) {
    frame.style.maxWidth=fit?'min(100%, '+(49*width/height)+'dvh)':'100%';
    zoom.textContent=fit?'크게 보기':'화면에 맞춤';
    zoom.setAttribute('aria-pressed',String(!fit));
  }
  zoom.onclick=()=>zoomToFit(zoom.getAttribute('aria-pressed')==='true');
  function update() {
    const [x,y,w,h]=fields.map(f=>f.valueAsNumber);
    const valid=[x,y,w,h].every(Number.isInteger)&&x>=0&&y>=0&&w>0&&h>0&&x+w<=width&&y+h<=height;
    el('photoApply').disabled=!valid;
    el('cropStatus').textContent=valid?'':'선택 영역을 원본 사진 안에 맞춰 주세요.';
    if (!valid) return;
    Object.assign(el('cropRect').style,{left:x/width*100+'%',top:y/height*100+'%',
      width:w/width*100+'%',height:h/height*100+'%'});
    return {x,y,w,h};
  }
  function set(x,y,w,h) {
    [x,y,w,h].forEach((v,i)=>{fields[i].value=v;});
    update();
  }
  for (const f of fields) f.oninput=update;
  el('photoReset').onclick=()=>set(0,0,width,height);
  function point(e) {
    const r=frame.getBoundingClientRect();
    return [Math.min(width,Math.max(0,Math.round((e.clientX-r.left)/r.width*width))),
      Math.min(height,Math.max(0,Math.round((e.clientY-r.top)/r.height*height)))];
  }
  frame.onpointerdown=e=>{
    if (!e.isPrimary || e.button!==0) return;
    frame.setPointerCapture(e.pointerId);
    origin=point(e);
  };
  frame.onpointermove=e=>{
    if (!origin || !frame.hasPointerCapture(e.pointerId)) return;
    const [x,y]=point(e),[a,b]=origin;
    if (x!==a && y!==b) set(Math.min(x,a),Math.min(y,b),Math.abs(x-a),Math.abs(y-b));
  };
  frame.onlostpointercapture=()=>{origin=null;};
  return {
    init(source){
      width=source.width;
      height=source.height;
      zoomToFit(true);
      image.src=source.src;
      viewport.scrollTop=0;
      [width-1,height-1,width,height].forEach((v,i)=>{fields[i].max=v;});
      set(0,0,width,height);
    },
    read:update,
  };
}
