import * as T from 'three';
import { disposeTree } from './context.js';
import { reflectCamera } from './framing.js';
import { pass } from './pass.js';
import { floorShader,contactFloor,crystalFloor } from './floor.js';

export function footprint(bounds) {
  const origin = bounds.getCenter(new T.Vector3());
  origin.y = bounds.min.y;
  const { x, z } = bounds.getSize(new T.Vector3());
  return { origin, size: new T.Vector2(x, z) };
}

const up = new T.Vector3(0,1,0);
export function lightStudio(context, look, bounds) {
  const { scene, uniforms: u, renderer, quality } = context;
  const { origin, size } = footprint(bounds);
  const mirror = new T.WebGLRenderTarget(16, 9, {
    minFilter: T.LinearMipmapLinearFilter, generateMipmaps: true,
  });
  const reflected = new T.PerspectiveCamera(27, 16/9, 3.6, 320);
  const vars = {
    reflection: { value: mirror.texture }, fH: { value: 0 }, desk: u.desk,
    section: u.section, light: u.light, origin: { value: origin }, aspect: { value: 1 },
    scale: { value: size.clone().divide(new T.Vector2(32,22.2)) },
    baseAngle:{value:0},roundBase: { value: Number(Boolean(look.roundBase)) },
    mode: {value:look.mode ?? (look.backdrop ? 1 : 0)}, keyLight:u.keyLight, lightTint:u.lightTint,
    backdrop: { value: new T.Vector3(...(look.backdrop || [0,0,0])) },
  };
  if (look.contacts) {
    vars.patches={value:Array.from({length:5},()=>new T.Vector4())};
    vars.axes={value:Array.from({length:5},()=>new T.Vector2())};
    vars.patchCount={value:0};
  }
  const floor = pass(look.crystal?crystalFloor:look.contacts?contactFloor:floorShader, vars);
  const scale = quality === 'preview' ? 0.34 : 0.5;
  let reflecting = false;
  return {
    origin,
    enabled: true,
    resize(width, height) {
      mirror.setSize(Math.ceil(width * scale), Math.ceil(height * scale));
      vars.aspect.value = Number((width / height).toFixed(6));
    },
    renderReflection(camera, visible) {
      if (reflecting) return;
      renderer.setRenderTarget(mirror);
      renderer.clear();
      if (!visible || !this.enabled) return;
      reflectCamera(camera, reflected, origin, up);
      reflecting = true;
      u.mirror.value = 1;
      try {
        // Only the product scene is reflected. The floor is a separate pass.
        renderer.render(scene, reflected);
      } finally {
        u.mirror.value = 0;
        reflecting = false;
      }
    },
    draw(camera,angle=0) {
      if (look.contacts) {
        const patches=look.contacts();
        vars.patchCount.value=patches.length;
        patches.forEach(([x,z,l,w,a],i)=>{
          vars.patches.value[i].set(x,z,l,w);
          vars.axes.value[i].set(Math.cos(a),Math.sin(a));
        });
      }
      vars.baseAngle.value=angle;
      vars.fH.value = Math.tan(camera.fov * Math.PI / 360);
      renderer.render(floor, camera);
    },
    dispose() { mirror.dispose(); disposeTree(floor); },
  };
}
