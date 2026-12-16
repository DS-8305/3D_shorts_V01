import { fitPhoto } from '../../brand/photo.js';
import { print,lightPaint } from '../packaging/label.js';

export function canLabel(brand,color,artwork) {
  const ink=lightPaint(color)?'#19372b':'#fff4df';
  return print(2048,1300,(g,text,w,h)=>{
    g.fillStyle=color; g.fillRect(0,0,w,h);
    if (artwork) {
      // Centre the print on the front-facing arc of the cylindrical UV map.
      fitPhoto(g,artwork,{x:w/2-329,y:62,width:658,height:h-124});
      return;
    }
    for (let i=-1;i<=1;i++) {
      g.save();
      g.translate(w/2+i*637,867+120*(i%2));
      g.rotate(i===0?-.3:.4);
      g.fillStyle='#fff2be';
      g.beginPath(); g.arc(0,0,236,0,2*Math.PI); g.fill();
      g.fillStyle=color;
      for (let j=0;j<9;j++) {
        g.rotate(2*Math.PI/9);
        g.beginPath(); g.moveTo(20,0); g.arc(0,0,206,.04,2*Math.PI/9-.04); g.fill();
      }
      g.fillStyle='#234f39';
      g.beginPath(); g.moveTo(40,-233); g.quadraticCurveTo(80,-341,262,-264);
      g.quadraticCurveTo(170,-167,40,-233); g.fill();
      g.restore();
    }
    for (let i=0;i<68;i++) {
      const x=32+i*1051%1981,y=590+i*127%615;
      if (Math.abs(x-1024)<250) continue;
      g.beginPath(); g.arc(x,y,3+i%8,0,Math.PI*2); g.fillStyle='#fff7'; g.fill();
    }
    text(brand.name,310,184,529,ink,900);
    text(brand.productName,403,51,435,ink,700);
    text(brand.wordmark,493,54,400,ink,700);
    text('S P A R K L I N G',1184,28,430,ink,700);
  });
}
