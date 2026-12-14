import * as T from 'three';
import { createProduct } from '../products/index.js';
import { resolveProfile } from '../project/profile.js';
import { timeAt } from '../project/clock.js';
import { createContext } from './context.js';
import { fitCamera, positionCamera, safeFrame } from './framing.js';
import { lightStudio } from './lighting.js';
import { createLens, renderLens } from './optics.js';
import { createTitle } from './title.js';
import { shutterRange } from './shutter.js';
import { renderSize } from './quality.js';

export function createStudio(canvas, project, quality = 'preview') {
  const profile = resolveProfile(project.output, project.direction.duration);
  const reference = project.direction.duration === 'v2';
  const context = createContext(canvas, quality);
  const { renderer, scene, uniforms: u } = context;
  context.project = structuredClone(project);
  let product, lights, lens, title, closed = false;
  try {
    product = createProduct(project.product.id, context, project.product.options);
    if (reference && !product.referenceTitle) throw new Error('이 상품에는 V2 비교 규격이 없습니다.');
    lights = lightStudio(context, product.look || {}, product.support || product.bounds);
    lens = createLens(context);
    title = createTitle(profile, project.brand, reference ? product.referenceTitle : null);
  } catch (error) {
    dispose();
    throw error;
  }
  const camera = new T.PerspectiveCamera(27, profile.width/profile.height, 3.6, 320);
  const second = camera.clone();
  const { sequence } = product;
  const rate = sequence.duration / profile.duration;
  const exposure = { fps: profile.frameCount / sequence.duration };
  const live = quality === 'preview';

  function resize(width, height) {
    if (closed) throw new Error('종료한 스튜디오입니다.');
    const size = renderSize(profile, quality, width, height);
    if (u.viewport.value.equals(new T.Vector2(size.width, size.height))) return size;
    renderer.setSize(size.width, size.height, false);
    u.viewport.value.set(size.width, size.height);
    lights.resize(size.width, size.height);
    lens.resize(size.width, size.height);
    product.displayPass?.resize(size.width, size.height);
    return size;
  }

  function poseAt(sample) {
    product.apply(sample);
    if (reference) return sample;
    const anchor = product.camera ? product.camera(sample) : sample;
    return fitCamera(product.bounds, anchor, profile, safeFrame(profile, sample.name === 'hero'));
  }

  function drawAt(seconds) {
    if (closed) throw new Error('종료한 스튜디오입니다.');
    if (!(Number.isFinite(seconds) && seconds >= 0 && seconds < profile.duration)) {
      throw new RangeError('프로젝트 시간 범위를 확인하세요.');
    }
    const s = sequence.sample(seconds * rate);
    const interval = { start: sequence.cuts[s.part], end: sequence.cuts[s.part+1] };
    const { other, sign } = shutterRange(s, interval, exposure);
    const adjacent = sequence.sample(other);
    positionCamera(second, poseAt(adjacent));
    const pose = poseAt(s);
    positionCamera(camera, pose);
    u.t.value = s.t;
    u.light.value = s.light;
    u.section.value = s.part;
    product.prepare?.(camera);
    lights.renderReflection(camera, product.reflect?.(s, live) ?? true);
    renderer.setRenderTarget(lens.target);
    renderer.clear();
    lights.draw(camera);
    renderer.render(scene, camera);
    renderLens(context, { lens, camera, second, pose, sign, motion: product.motion?.(s, adjacent) });
    title.draw(renderer, camera, s.title);
    return pose;
  }

  function dispose() {
    if (closed) return;
    closed = true;
    title?.dispose();
    lens?.dispose();
    lights?.dispose();
    product?.dispose();
    context.dispose();
  }

  resize(live ? canvas.clientWidth || 960 : profile.width, live ? canvas.clientHeight || 540 : profile.height);
  return {
    context, product, lights, profile, issues: title.issues, camera,
    drawFrame: frame => drawAt(timeAt(frame, profile)), drawAt, resize, dispose,
    heroFrame: Math.round(sequence.hero / sequence.duration * profile.frameCount),
    markers: sequence.markers.map(t => t / rate),
  };
}
