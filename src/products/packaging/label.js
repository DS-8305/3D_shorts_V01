import * as T from 'three';

export function print(w,h,draw) {
  const canvas=document.createElement('canvas');
  canvas.width=w;
  canvas.height=h;
  const ctx=canvas.getContext('2d');
  const text=(value,y,size,max,ink,weight=500,face='Arial')=>{
    ctx.textAlign='center';
    ctx.fillStyle=ink;
    ctx.font=weight+' '+size+'px '+face+', "Malgun Gothic", sans-serif';
    ctx.fillText(value,w/2,y,max);
  };
  draw(ctx,text,w,h);
  const tex=new T.CanvasTexture(canvas);
  tex.anisotropy=8;
  return tex;
}

export function lightPaint(color) {
  const rgb=parseInt(color.slice(1),16);
  return (rgb>>16)*.3+(rgb>>8&255)*.6+(rgb&255)*.1>132;
}
