import * as T from 'three';
export function paper(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')}
export function texture(ctx){
 const tex=new T.CanvasTexture(ctx.canvas);tex.colorSpace=T.NoColorSpace;tex.anisotropy=4;
 return tex;
}
export function rr(c,x,y,w,h,r,col,outline=null,lw=1){
 c.beginPath();c.roundRect(x,y,w,h,r);if(col){c.fillStyle=col;c.fill()}
 if(outline){c.lineWidth=lw;c.strokeStyle=outline;c.stroke()}
}
export function line(c,points,color,width=2,close=false){
 c.beginPath();for(let i=0;i<points.length;i+=2){i?c.lineTo(points[i],points[i+1]):c.moveTo(points[i],points[i+1])}
 c.lineCap='round';c.lineJoin='round';c.lineWidth=width;c.strokeStyle=color;
 if(close)c.closePath();c.stroke();
}
export function oval(c,x,y,r,col,stroke,lw=1,ry=r){
 c.beginPath();c.ellipse(x,y,r,ry,0,0,Math.PI*2);
 if(col){c.fillStyle=col;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}
}
export function type(c,s,x,y,size,color='#fff',weight=500,align='center'){
  c.font=weight+' '+size+'px "Helvetica Neue","Arial","Segoe UI",sans-serif';c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);
}
// Two original cubic contours, in a 100-unit square. The same curves build
// the physical inset, boot screen and the end card.
export function fruit(c,leaf=false){
 if(leaf){
    c.moveTo(50,23);c.bezierCurveTo(49.3,12,58.4,1.7,70.4,.4);
    c.bezierCurveTo(70.7,11.1,61.3,23.7,50,23);
 }else{
    c.moveTo(50.4,29.8);
    c.bezierCurveTo(45.9,29.9,39.7,24.8,32.7,25.1);
    c.bezierCurveTo(18.9,25.3,8,37.4,8.2,54.8);
    c.bezierCurveTo(8.2,70.8,16.2,85.6,23,93.8);
    c.bezierCurveTo(33.6,106.3,38.7,95.4,50.1,95.4);
    c.bezierCurveTo(60.9,95.4,65.7,105.5,76.4,94.1);
    c.bezierCurveTo(83.5,86.4,87.7,76.4,89.2,71.8);
    c.bezierCurveTo(74,65.6,70.6,45.5,85.8,35.2);
    c.bezierCurveTo(80,27.5,73.5,24.5,65.3,24.7);
    c.bezierCurveTo(59.4,24.9,53,29.8,50.4,29.8);
 }
 c.closePath()
}
export function mark(c,x,y,s,col){
 c.save();c.translate(x-s/2,y-s/2);c.scale(s/100,s/100);c.fillStyle=col;
 for(let leaf of [false,true]){c.beginPath();fruit(c,leaf);c.fill()}c.restore();
}
export function endcard(){
 const c=paper(1600,480);
 c.letterSpacing='-10px';type(c,'MacBook Pro',800,144,177,'#f9faff',600);
 const g=c.createLinearGradient(615,0,989,0);g.addColorStop(0,'#69c7ff');g.addColorStop(.47,'#e4ecff');g.addColorStop(1,'#ffbb90');
 mark(c,665,343,76,g);c.letterSpacing='-3px';type(c,'M6 Pro',833,348,81,g,540);
 return texture(c);
}
