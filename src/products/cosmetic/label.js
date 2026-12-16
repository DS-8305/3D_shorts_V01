import { fitPhoto } from '../../brand/photo.js';
import { print,lightPaint } from '../packaging/label.js';

export function jarLabel(brand,color,artwork) {
  const ink=lightPaint(color)?'#352243':'#fff4df';
  const side=print(2048,384,(g,text,w,h)=>{
    g.fillStyle=color; g.fillRect(0,0,w,h);
    text(brand.name,155,108,475,ink,400,'Georgia');
    text(brand.wordmark,225,33,450,ink,600);
    text(brand.productName,302,36,460,ink,500);
  });
  const top=print(1024,1024,(g,text,w,h)=>{
    g.fillStyle=color; g.fillRect(0,0,w,h);
    for (const r of [419,427]) {
      g.strokeStyle=ink+'55'; g.lineWidth=3;
      g.beginPath(); g.arc(512,512,r,0,Math.PI*2); g.stroke();
    }
    if (artwork) return fitPhoto(g,artwork,{x:226,y:226,width:572,height:572});
    for (const [offset,shade] of [[4,'#ffffff99'],[0,ink+'bb']]) {
      text(brand.name,510+offset,162,725,shade,400,'Georgia');
      text(brand.wordmark,618+offset,49,623,shade,500);
    }
  });
  return {side,top};
}
