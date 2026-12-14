import * as T from 'three';
import { layoutBrand } from '../brand/layout.js';
import { canvasMetrics, paintBrand } from '../brand/paint.js';
import { pass } from './pass.js';
import { disposeTree } from './context.js';
import { safeFrame } from './framing.js';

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

export function createTitle(profile, brand, referenceTitle) {
  const safe = safeFrame(profile, true);
  let texture, issues = [];
  if (referenceTitle) {
    texture = referenceTitle();
  } else {
    const canvas = document.createElement('canvas');
    const width = canvas.width = profile.width, height = canvas.height = profile.height;
    const ctx = canvas.getContext('2d');
    const top = profile.width < profile.height ? .075 : .034;
    const box = { x: width * .08, y: height * top, width: width * .84, height: height * (safe.top - top - .02) };
    const layout = layoutBrand(brand, box, canvasMetrics(ctx));
    issues = layout.issues;
    paintBrand(ctx, layout);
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
