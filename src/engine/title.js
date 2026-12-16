import * as T from 'three';
import { layoutBrand } from '../brand/layout.js';
import { canvasMetrics, paintBrand } from '../brand/paint.js';
import { pass } from './pass.js';
import { disposeTree } from './context.js';
import { photoBox } from '../brand/photo.js';
import { endBox,zones } from '../direction/titles.js';

const card=`
varying vec2 uv0;uniform sampler2D letters;uniform float reveal;
void main(){
 vec2 at=(uv0-vec2(.5,.88-.016*(1.-reveal)))/vec2(.369,.197)+.5;
 vec4 ink=texture2D(letters,at);
 gl_FragColor=vec4(ink.rgb,ink.a*reveal*smoothstep(.0,.2,reveal*1.55-at.x*.59));
}`;

const overlay = `
varying vec2 uv0;
uniform sampler2D letters;
uniform float reveal;
void main(){
  vec4 ink=texture2D(letters,uv0-vec2(0.,.015*(reveal-1.)));
  gl_FragColor=vec4(ink.rgb,ink.a*reveal);
}`;

// Preserve the chosen accent even when it needs a contrasting backing plate.
function paintCue(ctx,layout,light) {
  for (const line of layout.lines) {
    if (line.field!=='wordmark') {
      if (light) line.color='#141923';
      continue;
    }
    const rgb=parseInt(line.color.slice(1),16);
    const bright=((rgb>>16)*.3+(rgb>>8&255)*.6+(rgb&255)*.1)>135;
    if (light===bright) {
      ctx.fillStyle=bright ? '#131824' : '#f4f6fb';
      ctx.beginPath();
      ctx.roundRect(line.x-line.width/2-line.size*.21,line.y-line.size*.64,
        line.width+line.size*.42,line.size*1.3,line.size*.19);
      ctx.fill();
    }
  }
  paintBrand(ctx,layout);
}

function paintPhoto(ctx,image,area,w,h,light,tint) {
  ctx.save();
  ctx.fillStyle=light?'#f7f7f6':'#10131b';
  ctx.fillRect(0,0,w,h);
  const {x,y,width,height}=photoBox(area,image.width,image.height);
  const gradient=ctx.createRadialGradient(x+width/2,y+height/2,0,x+width/2,y+height/2,Math.max(width,height)*.87);
  gradient.addColorStop(0,tint+(light?'44':'50'));
  gradient.addColorStop(1,tint+'00');
  ctx.fillStyle=gradient;
  ctx.fillRect(0,0,w,h);
  ctx.shadowColor=light?'#191c232f':'#0007';
  ctx.shadowBlur=36*ctx.getTransform().a;
  ctx.shadowOffsetY=12*ctx.getTransform().a;
  ctx.drawImage(image,x,y,width,height);
  ctx.restore();
}

export function createTitle(profile, brand, referenceTitle, film, image) {
  let texture, issues = [];
  if (referenceTitle) {
    texture = referenceTitle();
  } else {
    const canvas = document.createElement('canvas');
    const width = canvas.width = profile.width, height = canvas.height = profile.height;
    const ctx = canvas.getContext('2d');
    const cue=film.titles[0];
    // Measure in FHD units so 4K retains the same line breaks and safe margins.
    const scale=Math.min(width,height)/1080;
    ctx.scale(scale,scale);
    const scaled=box=>Object.fromEntries(Object.entries(box).map(([k,v])=>[k,v/scale]));
    const metrics=canvasMetrics(ctx);
    // Keep short headlines on one line when the remaining text is still legible.
    const limit=cue.box.width/scale / Math.max((metrics(brand.productName,100,700)/100+.55)*2.25,
      metrics(brand.tagline,100,400)/100+.6);
    const cap=Math.max(Math.floor(1080*.036),Math.floor(limit));
    let layout=layoutBrand(brand,scaled(cue.box),metrics,Math.min(96,cap));
    const minimum=1080*.018;
    if (!image && (layout.issues.length || layout.lines.some(l=>l.size<minimum))) {
      cue.dedicated=true;
      cue.box=endBox(profile);
      layout=layoutBrand(brand,scaled(cue.box),metrics);
    }
    const light=film.look.background==='white';
    if (cue.dedicated && !layout.issues.length) {
      ctx.fillStyle=light ? '#f4f5f8' : '#10131b';
      ctx.fillRect(0,0,width/scale,height/scale);
    }
    issues=layout.issues;
    if (!issues.length) {
      if (image) paintPhoto(ctx,image,scaled(zones(profile).reserved),width/scale,height/scale,light,brand.color);
      paintCue(ctx,layout,light);
    }
    texture = new T.CanvasTexture(canvas);
    texture.anisotropy = 4;
  }
  const reveal = { value: 0 };
  const scene = pass(referenceTitle ? card : overlay, { letters: { value: texture }, reveal }, true);
  return {
    issues,
    draw(renderer, camera, opacity) {
      if (opacity <= 0) return;
      reveal.value = opacity;
      renderer.render(scene, camera);
    },
    dispose() { texture.dispose(); disposeTree(scene); },
  };
}
