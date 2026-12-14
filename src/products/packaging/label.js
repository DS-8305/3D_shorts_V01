import * as T from 'three';

// The print wraps around a lathed surface with the seam at the back.
export function printLabel(brand, color, jar) {
  const canvas = document.createElement('canvas');
  const w = canvas.width = 2048, h = canvas.height = jar ? 384 : 1300;
  const c = canvas.getContext('2d');
  c.fillStyle = color;
  c.fillRect(0,0,w,h);
  const rgb = parseInt(color.slice(1), 16);
  const light = (rgb >> 16) * 0.3 + (rgb >> 8 & 255) * 0.6 + (rgb & 255) * 0.1 > 132;
  const ink = light ? (jar ? '#352243' : '#18392f') : '#fff4df';
  function text(copy, y, size, weight, max, face = 'Arial') {
    c.textAlign = 'center';
    c.fillStyle = ink;
    c.font = weight + ' ' + size + 'px ' + face + ', "Malgun Gothic", sans-serif';
    c.fillText(copy, w / 2, y, max);
  }
  if (jar) {
    c.fillStyle = '#fff7';
    c.fillRect(0, 8, w, 3);
    c.fillRect(0, h - 16, w, 3);
    text(brand.name, 155, 108, 400, 460, 'Georgia');
    text(brand.wordmark, 225, 32, 600, 450);
    text(brand.productName, 303, 34, 500, 460);
  } else {
    for (let i = -1; i <= 1; i++) {
      c.save();
      c.translate(w/2 + i*655, 867 + 120*(i%2));
      c.rotate(i === 0 ? -0.3 : 0.4);
      c.fillStyle = '#fff2be';
      c.beginPath(); c.arc(0,0,238,0,2*Math.PI); c.fill();
      c.fillStyle = color;
      for (let j = 0; j < 9; j++) {
        c.rotate(2*Math.PI/9);
        c.beginPath(); c.moveTo(20, 0); c.arc(0,0,208,0.04,2*Math.PI/9-0.04); c.fill();
      }
      c.fillStyle = '#234f39';
      c.beginPath(); c.moveTo(40,-233); c.quadraticCurveTo(80,-341,262,-264);
      c.quadraticCurveTo(170,-167,40,-233); c.fill();
      c.restore();
    }
    for (let i = 0; i < 68; i++) {
      const x = i*1051 % 1981, y = 590 + (i*127 % 615);
      if (Math.abs(x-1024) < 250) continue;
      c.beginPath(); c.arc(x,y,3+i%8,0,Math.PI*2); c.fillStyle = '#fff7'; c.fill();
    }
    text(brand.name, 310, 190, 900, 553);
    text(brand.productName, 403, 49, 700, 435);
    text(brand.wordmark, 495, 58, 700, 400);
    text('S P A R K L I N G', 1230, 28, 700, 430);
  }
  const tex = new T.CanvasTexture(canvas);
  tex.anisotropy = 8;
  return tex;
}
