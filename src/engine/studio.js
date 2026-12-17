import * as T from 'three';
import { createRelief } from './relief.js';
import { createPhotoSet } from './photo-set.js';
import { photoImage } from '../brand/photo-image.js';
import { createProduct } from '../products/index.js';
import { resolveProfile } from '../project/profile.js';
import { timeAt } from '../project/clock.js';
import { createContext } from './context.js';
import { positionCamera } from './framing.js';
import { compileFilm } from '../direction/compile.js';
import { sampleFilm } from '../direction/sample.js';
import { configureBackdrop } from './backdrop.js';
import { lightStudio } from './lighting.js';
import { createLens, renderLens } from './optics.js';
import { createTitle } from './title.js';
import { shutterRange } from './shutter.js';
import { renderSize } from './quality.js';

export function createStudio(canvas, project, quality = 'preview') {
  const profile = resolveProfile(project.output, project.direction.duration);
  const reference = project.direction.duration === 'v2';
  const film = reference ? null : compileFilm(project);
  const context = createContext(canvas, quality);
  const { renderer, scene, uniforms: u } = context;
  context.project = structuredClone(project);
  let product, lights, lens, title, photoSet, closed = false;
  try {
    if(project.story?.relief) {
      product=createRelief({project,film,context});
      title=createTitle(profile,project.brand,null,film,null);
    } else {
      const image=photoImage(project.photo);
      if (project.photo?.mode==='surface') context.artwork=image;
      product = createProduct(project.product.id, context, project.product.options);
      if (reference && !product.referenceTitle) throw new Error('이 상품에는 V2 비교 규격이 없습니다.');
      const look = configureBackdrop(context,film,product.look);
      lights = lightStudio(context,look,product.support || product.bounds);
      lens = createLens(context);
      title = createTitle(profile, project.brand, reference ? product.referenceTitle : null, film,
        project.story && (!film.product.tint || project.story.photosOnly) ? photoImage(project.story.items[0]) : project.photo?.mode==='ending' ? image : null);
      if (project.story) photoSet=createPhotoSet(project,film);
    }
  } catch (error) {
    dispose();
    throw error;
  }
  const camera = new T.PerspectiveCamera(27, profile.width/profile.height, 3.6, 320);
  const second = camera.clone();
  const sequence = reference ? product.sequence : null;
  const exposure = { fps: reference ? profile.fps : 1 };
  const live = quality === 'preview';

  function resize(width, height) {
    if (closed) throw new Error('종료한 스튜디오입니다.');
    const size = renderSize(profile, quality, width, height);
    if (u.viewport.value.equals(new T.Vector2(size.width, size.height))) return size;
    renderer.setSize(size.width, size.height, false);
    u.viewport.value.set(size.width, size.height);
    lights?.resize(size.width, size.height);
    lens?.resize(size.width, size.height);
    product.displayPass?.resize(size.width, size.height);
    return size;
  }

  function drawAt(seconds, titleOpacity) {
    if (closed) throw new Error('종료한 스튜디오입니다.');
    if (!(Number.isFinite(seconds) && seconds >= 0 && seconds < profile.duration)) {
      throw new RangeError('프로젝트 시간 범위를 확인하세요.');
    }
    if (!reference) return drawFrame(Math.min(profile.frameCount-1, Math.floor(seconds*profile.fps+1e-8)),film,titleOpacity);
    const s = sequence.sample(seconds);
    const interval = { start:sequence.cuts[s.part], end:sequence.cuts[s.part+1] };
    const { other, sign } = shutterRange(s,interval,exposure);
    return draw(s,sequence.sample(other),sign,titleOpacity);
  }

  function drawFrame(frame, timeline = film, titleOpacity) {
    if (closed) throw new Error('종료한 스튜디오입니다.');
    const seconds = timeAt(frame,profile);
    if (reference) return drawAt(seconds,titleOpacity);
    const s = sampleFilm(timeline,frame);
    if(project.story?.relief) {
      product.draw(s,titleOpacity!==0);
      title.draw(renderer,product.camera,titleOpacity??s.title);
      return s;
    }
    const { startFrame:start, endFrame:end } = timeline.cuts[s.part];
    const { other, sign } = shutterRange({t:frame},{start,end},exposure);
    return draw(s,sampleFilm(timeline,other),sign,titleOpacity);
  }

  function draw(s,adjacent,sign,titleOpacity) {
    positionCamera(second,adjacent);
    product.apply(s);
    const pose = s;
    positionCamera(camera,pose);
    u.t.value = s.t;
    u.light.value = s.light;
    u.section.value = s.part;
    const shot=film?.photos?.find(c=>s.frame>=c.startFrame && s.frame<c.endFrame);
    if (shot && (!shot.cover || project.story.photosOnly)) {
      photoSet.draw(renderer,shot,s.frame,!shot.cover && titleOpacity!==0);
      title.draw(renderer,camera,titleOpacity??s.title);
      return pose;
    }
    product.prepare?.(camera);
    lights.renderReflection(camera, product.reflect?.(s, live) ?? true);
    renderer.setRenderTarget(lens.target);
    renderer.clear();
    lights.draw(camera,product.look?.roundBase ? 0 : product.root.rotation.y);
    renderer.render(scene, camera);
    renderLens(context, { lens, camera, second, pose, sign, motion: product.motion?.(s, adjacent) });
    title.draw(renderer, camera, titleOpacity ?? s.title);
    return pose;
  }

  function dispose() {
    if (closed) return;
    closed = true;
    photoSet?.dispose();
    title?.dispose();
    lens?.dispose();
    lights?.dispose();
    product?.dispose();
    context.dispose();
  }

  resize(live ? canvas.clientWidth || 960 : profile.width, live ? canvas.clientHeight || 540 : profile.height);
  return {
    context, product, lights, profile, film, issues: [...(film?.issues || []),...title.issues], camera:project.story?.relief?product.camera:camera,
    drawFrame, drawAt, resize, dispose,
    heroFrame: reference ? Math.round(sequence.hero * profile.fps) : film.heroFrame,
    markers: reference ? [...sequence.markers] : film.cuts.map(c => c.startFrame/profile.fps),
  };
}
