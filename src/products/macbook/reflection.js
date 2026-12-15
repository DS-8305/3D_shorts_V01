import * as T from 'three';
import { reflectCamera } from '../../engine/framing.js';
import { disposeTree } from '../../engine/context.js';
import { radianceMaterial } from './screen.js';

export function updateDisplay(instance, sample) {
  for (const key of ['boot', 'power', 'desktop', 'app', 'expand']) {
    instance.panel.uniforms[key].value = sample[key];
  }
  return {
    glow: sample.desktop * sample.power > 0,
    keys: ['unfold', 'keys', 'action', 'feature'].includes(sample.name) || (sample.name === 'desktop' && sample.desktop < 1),
  };
}

export function createReflection(context, model) {
  const { renderer, uniforms: u, scene } = context;
  const mip = { minFilter: T.LinearMipmapLinearFilter, generateMipmaps: true };
  const glass = new T.WebGLRenderTarget(16, 9, mip);
  const glow = new T.WebGLRenderTarget(192, 128, { ...mip, depthBuffer: false });
  const lens = new T.PerspectiveCamera(27, 16/9, 3.6, 320);
  const emission = new T.Scene();
  const emitter = new T.Mesh(new T.PlaneGeometry(2, 2), radianceMaterial(model.panel.uniforms));
  emitter.frustumCulled = false;
  emission.add(emitter);
  u.emission.value = glow.texture;
  u.keyMirror.value = glass.texture;
  return {
    resize(width, height) { glass.setSize(Math.ceil(width * 0.42), Math.ceil(height * 0.42)); },
    draw(camera, state) {
      if (state.glow) {
        renderer.setRenderTarget(glow);
        renderer.clear();
        renderer.render(emission, camera);
      }
      renderer.setRenderTarget(glass);
      renderer.clear();
      if (!state.keys) return;
      const normal = new T.Vector3(0, -Math.cos(u.open.value), Math.sin(u.open.value));
      const pivot = model.hinge.position.clone().addScaledVector(normal, 0.0645 * model.hinge.scale.y);
      reflectCamera(camera, lens, pivot, normal);
      model.hinge.visible = false;
      try {
        renderer.render(scene, lens);
      } finally {
        model.hinge.visible = true;
      }
    },
    dispose() {
      glass.dispose();
      glow.dispose();
      disposeTree(emission);
      u.emission.value = u.keyMirror.value = null;
    },
  };
}
