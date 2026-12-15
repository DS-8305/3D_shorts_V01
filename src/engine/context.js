import * as T from 'three';
import { createSurface } from './surface.js';

export function createContext(canvas, quality = 'preview') {
  if (!['preview', 'output'].includes(quality)) throw new RangeError('렌더 품질을 확인하세요.');
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  renderer.autoClear = false;
  renderer.setClearColor(0);
  const scene = new T.Scene();
  const uniforms = createSurface();
  let closed = false;
  return {
    renderer, scene, uniforms, quality,
    dispose() {
      if (closed) return;
      closed = true;
      scene.clear();
      uniforms.grainMap.value.dispose();
      // The editor reuses one canvas. A 2D label upload can leave FLIP_Y
      // set on its WebGL context, invalid for the next renderer's 3D textures.
      const gl=renderer.getContext();
      if (!gl.isContextLost()) {
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
      }
      renderer.dispose();
    },
  };
}

export function disposeTree(root) {
  const resources = new Set();
  root.traverse(node => {
    if (node.isInstancedMesh) resources.add(node);
    if (node.geometry) resources.add(node.geometry);
    if (node.material) {
      for (const material of [node.material].flat()) resources.add(material);
    }
  });
  root.removeFromParent();
  for (const resource of resources) resource.dispose();
  root.clear();
}
