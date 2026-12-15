import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import * as T from 'three';
import { shot, names, cuts, DURATION } from '../../reference/v2/src/timeline.js';
import { resolveProfile } from '../../src/project/profile.js';

const json = path => JSON.parse(readFileSync(path, 'utf8'));
const evidence = () => json('evidence/renderer/comparison.json');
const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, a + ' ≠ ' + b);

test('S011 렌더링 상태를 인스턴스별로 분리', async () => {
  assert.ok(existsSync('src/engine/context.js'));
  const { createSurface } = await import('../../src/engine/surface.js');
  const a = createSurface(), b = createSurface();
  a.t.value = 7;
  a.viewport.value.set(120, 240);
  assert.equal(b.t.value, 0);
  assert.equal(b.viewport.value.x, 0);
  assert.notEqual(a.grainMap.value, b.grainMap.value);
  a.grainMap.value.dispose();
  b.grainMap.value.dispose();
  assert.equal(evidence().independent, true);
});

test('S012 제품 등록 규격 확정', async () => {
  assert.ok(existsSync('src/products/registry.js'));
  const { registerProduct, createProduct } = await import('../../src/products/registry.js');
  const root = new T.Group();
  const bounds = new T.Box3(new T.Vector3(-1, 0, -1), new T.Vector3(1, 1, 1));
  const def = {
    id: 'unit', defaults: { radius: 1 }, validate: o => o.radius > 0,
    create(ctx, options) {
      ctx.add(root);
      return { root, bounds, anchors: { full: root }, actions: {}, options,
        apply() {}, dispose() { root.removeFromParent(); } };
    },
  };
  registerProduct(def);
  assert.throws(() => registerProduct(def), /unit/);
  assert.throws(() => createProduct('none'), /none/);
  const scene = new T.Scene();
  assert.throws(() => createProduct('unit', scene, { radius: -1 }), /unit/);
  const obj = createProduct('unit', scene);
  assert.equal(obj.options.radius, 1);
  obj.dispose();
  assert.equal(scene.children.length, 0);
  registerProduct({ ...def, id: 'broken', create: ctx => ({ ...def.create(ctx, {}), anchors: {} }) });
  assert.throws(() => createProduct('broken', scene), /full/);
  assert.equal(scene.children.length, 0);
});

test('S013 공통 형상 도구 분리', async () => {
  assert.ok(existsSync('src/engine/geometry.js'));
  const { billet, batch, mesh } = await import('../../src/engine/geometry.js');
  for (const dish of [0, 0.037]) {
    const g = billet(1.634, 1.705, 0.182, 0.184, 0.079, 0.032, 7, false, dish);
    const { position: p, normal: n } = g.attributes;
    assert.ok(n.array.every(Number.isFinite) && p.array.every(Number.isFinite));
    assert.ok(g.index.array.every(i => i < p.count));
    close(p.getY(p.count - 1), 0.091 - dish);
    const edges = new Map();
    for (let k = 0; k < g.index.count; k += 3) {
      const [a,b,c] = g.index.array.subarray(k, k + 3);
      if (a >= p.count - 2) {
        const ny = p.getZ(b) * p.getX(c) - p.getX(b) * p.getZ(c);
        assert.ok(ny * n.getY(a) > 0);
      }
      for (const [u,v] of [[a,b],[b,c],[c,a]]) {
        const id = Math.min(u, v) + '/' + Math.max(u, v);
        edges.set(id, (edges.get(id) || 0) + (u < v ? 1 : -1));
      }
    }
    assert.ok([...edges.values()].every(x => x === 0));
    g.dispose();
  }
  const group = new T.Group(), mat = new T.MeshBasicMaterial();
  for (const x of [-1, 0, 1]) mesh(group, new T.BoxGeometry(), mat, x);
  const lid = group.children[0];
  lid.userData.movable = true;
  batch(group);
  assert.equal(group.children.length, 2);
  assert.equal(lid.parent, group);
  lid.rotation.x = -1;
  assert.equal(group.children[1].rotation.x, 0);
});

test('S014 맥북 본체와 힌지 이식', async () => {
  assert.ok(existsSync('src/products/macbook/index.js'));
  const { hingePose } = await import('../../src/products/macbook/index.js');
  for (const [value, degrees] of [[0,0],[0.5,53],[1,106],[0.5,53],[0,0]]) {
    close(hingePose(value), -degrees * Math.PI / 180);
  }
  const report = evidence();
  assert.deepEqual(report.lids, [0,53,106,53,0]);
  assert.ok(report.anchorsFollow);
});

test('S015 부팅과 화면 반사 복원', () => {
  assert.ok(existsSync('src/products/macbook/reflection.js'));
  const report = evidence();
  assert.deepEqual(report.display, [5.06,6.61,11.75,13.23]);
  assert.equal(report.genericScreenPasses, 0);
  for (const seconds of report.display) assert.ok(report.frames.find(f => f.seconds === seconds).mae < 0.2);
});

test('S016 화면 비율과 제품 구도 맞춤', async () => {
  assert.ok(existsSync('src/engine/framing.js'));
  const { fitCamera, positionCamera, safeFrame } = await import('../../src/engine/framing.js');
  const bounds = new T.Box3(new T.Vector3(-16,0,-17.5), new T.Vector3(16,23,11.1));
  for (const aspect of ['16:9','9:16','1:1','4:5']) {
    const profile = resolveProfile({ aspect, size: 'fhd', fps: 60 }, 15);
    const camera = new T.PerspectiveCamera(30, profile.width / profile.height, 3.6, 320);
    for (const t of [5.06, 11.75, 14, 16.25, 19.14]) {
      const s = shot(t), safe = safeFrame(profile, s.name === 'hero');
      const pose = fitCamera(bounds, s, profile, safe);
      positionCamera(camera, pose);
      for (const x of [-16,16]) for (const y of [0,23]) for (const z of [-17.5,11.1]) {
        const p = new T.Vector3(x,y,z).project(camera);
        assert.ok(Math.abs(p.x) <= 1 - 2 * safe.side + 1e-6);
        assert.ok(p.y <= 1 - 2 * safe.top + 1e-6 && p.y >= 2 * safe.bottom - 1 - 1e-6);
        assert.ok(Math.abs(p.z) < 1);
      }
      close(camera.projectionMatrix.elements[0] * profile.width, camera.projectionMatrix.elements[5] * profile.height);
    }
  }
});

test('S017 스튜디오 조명과 접지감', async () => {
  assert.ok(existsSync('src/engine/lighting.js'));
  const { footprint } = await import('../../src/engine/lighting.js');
  const small = footprint(new T.Box3(new T.Vector3(-2,3,0), new T.Vector3(2,6,4)));
  assert.deepEqual(small.origin.toArray(), [0,3,2]);
  assert.deepEqual(small.size.toArray(), [4,4]);
  assert.ok(evidence().reflectionToggle);
  const [ground, raised] = evidence().contact;
  assert.ok(ground.near < ground.outside && raised.near < raised.outside);
  assert.ok(Math.abs(ground.near - raised.near) <= 3);
});

test('S018 피사계 심도와 모션 블러', async () => {
  assert.ok(existsSync('src/engine/shutter.js'));
  const { shutterRange, rigidMotion } = await import('../../src/engine/shutter.js');
  for (let i = 0; i < 10; i++) {
    const start = cuts[i], end = cuts[i+1];
    for (const t of [start, start+1/120, end-1/120, end-1e-7]) {
      const r = shutterRange({ t }, { start, end }, { fps: 120 });
      assert.ok(r.other >= start && r.other < end);
      close((t - r.other) * r.sign, 1/240);
    }
  }
  const a = new T.Matrix4().makeTranslation(4,2,3), b = new T.Matrix4().makeTranslation(1,3,7);
  assert.deepEqual(new T.Vector3(4,2,3).applyMatrix4(rigidMotion(a,b)).toArray(), [1,3,7]);
  assert.ok(rigidMotion(a,a).equals(new T.Matrix4()));
  assert.equal(evidence().cutEdges, 18);
});

test('S019 미리보기·출력의 공통 그리기 경로', async () => {
  assert.ok(existsSync('src/engine/studio.js'));
  const { renderSize } = await import('../../src/engine/quality.js');
  const p = { width:1080, height:1920 };
  assert.deepEqual(renderSize(p, 'output', 240, 320), p);
  assert.deepEqual(renderSize(p, 'preview', 360, 640), { width:360, height:640 });
  assert.throws(() => renderSize(p, 'draft', 360, 640));
  assert.ok(evidence().qualityParity && evidence().disposed);
  assert.ok(evidence().resourcesReleased);
});

test('S020 맥북 V2와 동등성 검수', async () => {
  assert.ok(existsSync('src/products/macbook/reference.js'));
  const { referenceSample } = await import('../../src/products/macbook/reference.js');
  const seen = new Set();
  for (let i = 0; i < 2492; i++) {
    const s = referenceSample(i/120);
    assert.deepEqual(s, shot(i/120));
    seen.add(s.name);
  }
  assert.deepEqual([...seen], names);
  assert.equal(referenceSample(DURATION).t, 0);
  const report = evidence();
  assert.ok(existsSync('evidence/renderer/index.html'));
  const { verified, manifest } = await import('../../tools/reference.mjs');
  assert.equal(report.archive, manifest.archive.sha256);
  for (const [key, asset] of Object.entries(report.samples)) assert.ok(verified(asset, '.').length, key);
  assert.deepEqual(report.frames.map(f => f.seconds), json('evidence/reference/shots.json').frames.map(f => f.seconds));
  for (const frame of report.frames) {
    assert.ok(frame.mae <= 0.2 && frame.maxDelta <= 12, frame.name);
    assert.ok(verified(frame, '.').length);
  }
  assert.equal(report.playback.frames, 2492);
  assert.deepEqual(report.playback.cuts, names);
});

test('S012 세로 쇼핑 쇼츠 설정은 화면과 힌지가 없는 상품도 지원한다', async () => {
  const { parseProject } = await import('../../src/project/schema.js');
  for (const id of ['can', 'cosmetic']) {
    const project = json('fixtures/projects/mac-default.json');
    project.product = json('fixtures/projects/'+id+'.json').product;
    project.output.aspect = '9:16';
    assert.deepEqual(parseProject(project), project);
    project.direction.duration = 'v2';
    project.output.aspect = '16:9';
    project.output.fps = 120;
    assert.ok(parseProject(project).some(i => i.path === 'product.id'));
  }
});
