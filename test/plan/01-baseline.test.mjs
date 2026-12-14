import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const json = path => JSON.parse(readFileSync(path, 'utf8'));
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');

test('S001 원본을 보존할 작업 공간 분리', () => {
  assert.ok(existsSync('reference/manifest.json'), 'V2 원본 대조표가 없습니다.');
  const manifest = json('reference/manifest.json');
  assert.equal(manifest.archive.sha256, 'a4aec34f4d898e2e99573ffa8dc464fb3b9c08ed5d89c79c5d18c5ad71a9b73b');
  assert.equal(manifest.files.length, 35);
  assert.equal(manifest.files.length + manifest.excluded.length, 38);
  const root = 'reference/v2';
  const actual = readdirSync(root, { recursive: true, withFileTypes: true });
  const paths = actual.filter(f => !f.isDirectory()).map(f =>
    join(f.parentPath, f.name).replaceAll('\\', '/').slice(root.length + 1));
  assert.deepEqual(paths.sort(), manifest.files.map(f => f.path).sort());
  for (const entry of manifest.files) {
    assert.match(entry.path, /^(?:(?:src|test|compare|compare\/v1)\/[\w.-]+\.(?:m?js|html)|README\.md|package(?:-lock)?\.json|(?:build|delivery|render)\.mjs)$/);
    assert.equal(hash(join(root, entry.path)), entry.sha256, entry.path);
  }
  const studio = json('package.json');
  const reference = json(root + '/package.json');
  assert.notEqual(studio.name, reference.name);
  for (const section of ['dependencies', 'devDependencies']) {
    assert.deepEqual(studio[section], reference[section]);
    assert.deepEqual(json('package-lock.json').packages[''][section], studio[section]);
  }
});

test('S002 Windows 제작 환경 점검', async () => {
  assert.ok(existsSync('tools/preflight.mjs'), '제작 도구 진단기가 필요합니다.');
  const { assessTools, inspectTools } = await import('../../tools/preflight.mjs');
  const ready = { node: true, lock: true, browser: true, webgl2: true,
    ffmpeg: true, ffprobe: true, h264: true, aac: true };
  assert.deepEqual(assessTools(ready), { html: true, mp4: true, issues: [] });
  const missing = assessTools({ ...ready, ffprobe: false });
  assert.equal(missing.html, true);
  assert.equal(missing.mp4, false);
  assert.deepEqual(missing.issues.map(i => i.tool), ['FFprobe']);
  assert.match(missing.issues[0].impact, /MP4/);
  assert.equal(assessTools({ ...ready, webgl2: false }).html, false);
  const report = await inspectTools({ ffprobe: join(import.meta.dirname, 'missing-ffprobe.exe'), browser: [] });
  assert.equal(report.checks.ffprobe, false);
  assert.ok(report.issues.some(i => i.tool === 'FFprobe'));
  assert.equal(report.checks.lock, true);
});

test('S003 기존 V2 검증을 재현', () => {
  assert.ok(existsSync('evidence/reference/tests.json'), '격리된 실제 V2 검사 결과가 없습니다.');
  const result = json('evidence/reference/tests.json');
  assert.equal(result.archive, json('reference/manifest.json').archive.sha256);
  assert.equal(result.tools.html, true);
  assert.deepEqual(result.steps.map(s => s.command), [
    'npm ci --offline --no-audit --no-fund', 'npm run build', 'npm run compare',
    'npm test', 'npm run check:browser', 'npm run check:compare',
  ]);
  for (const step of result.steps) assert.equal(step.exitCode, 0, step.command);
  assert.deepEqual(result.film, { tests: 11, pass: 11, fail: 0, skipped: 0 });
  for (const file of json('reference/manifest.json').excluded.filter(f => f.path.endsWith('.html'))) {
    assert.equal(result.builds[file.path], file.sha256);
  }
  assert.equal(result.passed, true);
});

test('S004 10개 컷의 비교 기준 고정', async () => {
  assert.ok(existsSync('evidence/reference/shots.json'), '실제 기준 캡처가 없습니다.');
  const { shot } = await import('../../reference/v2/src/timeline.js');
  const report = json('evidence/reference/shots.json');
  assert.equal(report.archive, json('reference/manifest.json').archive.sha256);
  assert.deepEqual(report.frames.map(f => f.frame), [106, 286, 390, 607, 793, 1010, 1410, 1588, 1680, 1950, 2297]);
  assert.deepEqual(report.frames.map(f => f.name), [
    'satin', 'inlay', 'ports', 'unfold', 'unfold', 'keys', 'desktop', 'spill', 'orbit', 'hero', 'close',
  ]);
  for (const f of report.frames) {
    assert.equal(shot(f.seconds).name, f.name);
    assert.equal(f.frame, Math.round(f.seconds * 120));
    assert.equal(hash(f.path), f.sha256);
    assert.ok(f.maxDelta >= 0 && f.maxDelta <= 255);
    assert.ok(f.changedPixels >= 0 && f.changedPixels <= report.width * report.height);
  }
  assert.equal(new Set(report.frames.map(f => f.sha256)).size, 11);
});

const example = name => json('fixtures/projects/' + name + '.json');
const standard = () => example('mac-default');

test('S005 프로젝트 설정의 입력 규칙', async () => {
  assert.ok(existsSync('src/project/schema.js'), '프로젝트 검증기가 필요합니다.');
  const { parseProject } = await import('../../src/project/schema.js');
  const project = standard();
  const valid = parseProject(project);
  assert.deepEqual(valid, project);
  valid.brand.name = 'changed';
  assert.notEqual(valid.brand.name, project.brand.name);

  project.product.options.widthMm = -1;
  project.brand.color = '#aa550g';
  project.brand.name = '  ';
  project.audio.musicGain = Infinity;
  project.output.formats = ['png', 'png', 'tiff'];
  project.direction.overrides = null;
  project.seed = 4294967296;
  project.output.folder = 'disallowed';
  project.extra = true;
  const before = structuredClone(project);
  const issues = parseProject(project);
  assert.deepEqual(project, before);
  for (const name of ['product.options.widthMm', 'brand.color', 'brand.name', 'audio.musicGain',
    'output.formats[1]', 'output.formats[2]', 'direction.overrides', 'seed', 'output.folder', 'extra']) {
    assert.ok(issues.some(i => i.path === name && i.reason && i.hint), name);
  }
  for (const input of [false, null, 0, [], {}, { product: null }, { brand: 'x' }]) {
    assert.ok(parseProject(input).length > 0);
  }
  const bad = standard();
  bad.product.id = 'unknown';
  bad.output.fps = '60';
  bad.direction.duration = 7;
  bad.output.size = '8k';
  assert.deepEqual(parseProject(bad).map(i => i.path).sort(),
    ['direction.duration', 'output.fps', 'output.size', 'product.id']);
});

test('S006 비율·해상도·재생 시간 표준화', async () => {
  assert.ok(existsSync('src/project/profile.js'), '영상 규격 계산기가 필요합니다.');
  const { resolveProfile } = await import('../../src/project/profile.js');
  const sizes = {
    '16:9': [[1920, 1080], [3840, 2160]],
    '9:16': [[1080, 1920], [2160, 3840]],
    '1:1': [[1080, 1080], [2160, 2160]],
    '4:5': [[1080, 1350], [2160, 2700]],
  };
  const unique = new Set();
  for (const [aspect, choices] of Object.entries(sizes)) {
    for (const [i, [width, height]] of choices.entries()) {
      const size = ['fhd', '4k'][i];
      for (const fps of [24, 30, 60, 120]) {
        for (const duration of [5, 10, 15, 20, 30]) {
          const p = resolveProfile({ aspect, size, fps }, duration);
          assert.deepEqual(p, { width, height, fps, duration, frameCount: fps * duration });
          unique.add(JSON.stringify(p));
        }
      }
    }
  }
  assert.equal(unique.size, 160);
  const output = { aspect: '16:9', size: 'fhd', fps: 120 };
  assert.deepEqual(resolveProfile(output, 'v2'), {
    width: 1920, height: 1080, fps: 120, duration: 2492 / 120, frameCount: 2492,
  });
  for (const patch of [{ aspect: '1:3' }, { size: '8k' }, { fps: 25 }, { fps: '60' }, { aspect: 'constructor' }]) {
    assert.throws(() => resolveProfile({ ...output, ...patch }, 5), RangeError);
  }
  for (const duration of [0, 5.5, '10', 2492 / 120]) assert.throws(() => resolveProfile(output, duration));
  assert.throws(() => resolveProfile({ ...output, fps: 60 }, 'v2'));
  assert.throws(() => resolveProfile({ ...output, aspect: '9:16' }, 'v2'));
});

test('S007 프레임 시간과 난수 고정', async () => {
  assert.ok(existsSync('src/project/clock.js') && existsSync('src/project/seed.js'), '프레임 시계와 시드가 필요합니다.');
  const { timeAt } = await import('../../src/project/clock.js');
  const { seedFor } = await import('../../src/project/seed.js');
  const profile = { fps: 120, frameCount: 600 };
  assert.deepEqual([0, 119, 0, 599].map(n => timeAt(n, profile)), [0, 119 / 120, 0, 599 / 120]);
  for (const invalid of [600, -1, 0.5, '2', NaN]) assert.throws(() => timeAt(invalid, profile));
  assert.throws(() => timeAt(0, { fps: 0, frameCount: 10 }));
  const light = seedFor(12, '조명');
  assert.ok(Number.isInteger(light) && light >= 0 && light <= 0xffffffff);
  assert.notEqual(seedFor(12, '재질'), light);
  assert.notEqual(seedFor(13, '조명'), light);
  assert.equal(seedFor(12, '조명'), light);
  assert.throws(() => seedFor(-1, 'light'));
  assert.throws(() => seedFor(0, ''));
});

test('S008 설정 저장과 이전 형식 복구', async () => {
  assert.ok(existsSync('src/project/codec.js'), '설정 코덱이 필요합니다.');
  const { decodeProject, encodeProject } = await import('../../src/project/codec.js');
  const current = standard();
  current.brand.tagline = '새로운 "시작"\n</script> & 빛';
  const encoded = encodeProject(current);
  assert.deepEqual(decodeProject(encoded), current);
  assert.equal(encodeProject(decodeProject(encoded)), encoded);
  const draft = readFileSync('fixtures/projects/draft-v0.json', 'utf8');
  assert.deepEqual(decodeProject(draft), standard());
  const future = { ...current, schemaVersion: 2, future: '유지' };
  const source = JSON.stringify(future);
  assert.equal(decodeProject(source)[0].path, 'schemaVersion');
  assert.equal(source, JSON.stringify(future));
  assert.throws(() => encodeProject(future));
  assert.throws(() => encodeProject({ ...current, seed: -10 }));
  for (const corrupt of ['{', 'null', '[]', '{}', '{"schemaVersion":0}', '42']) {
    assert.ok(decodeProject(corrupt).length > 0);
  }
  assert.ok(Array.isArray(decodeProject(JSON.stringify({ ...JSON.parse(draft), other: 'data' }))));
});

test('S009 브랜드와 문구 표시 규칙', async () => {
  assert.ok(existsSync('src/brand/layout.js') && existsSync('src/brand/paint.js'), '브랜드 배치와 캔버스 출력이 필요합니다.');
  const { layoutBrand } = await import('../../src/brand/layout.js');
  const box = { x: 8, y: 18, width: 440, height: 260 };
  const measure = (text, size) => Array.from(text).length * size;
  const brand = { ...standard().brand, name: '<b>Studio</b>', tagline: '빛을 켜다\n일상을 바꾸다' };
  const fit = layoutBrand(brand, box, measure);
  assert.deepEqual(fit.issues, []);
  for (const field of ['name', 'productName', 'tagline', 'wordmark']) {
    const content = fit.lines.filter(l => l.field === field).map(l => l.text).join('');
    assert.equal(content, brand[field].replaceAll('\n', ''));
  }
  assert.equal(fit.lines.filter(l => l.field === 'tagline').length, 2);
  for (const line of fit.lines) {
    assert.ok(line.x - line.width / 2 >= box.x && line.x + line.width / 2 <= box.x + box.width);
    assert.ok(line.y - line.size / 2 >= box.y && line.y + line.size / 2 <= box.y + box.height);
    assert.ok(line.size >= 12);
  }
  const korean = layoutBrand({ ...brand, productName: '새로워지는 시작' }, { width: 280, height: 470 }, measure);
  assert.deepEqual(korean.lines.filter(l => l.field === 'productName').map(l => l.text.trim()), ['새로워지는', '시작']);
  const wrapped = layoutBrand({ ...brand, productName: '🌗'.repeat(20) }, box, measure);
  assert.equal(wrapped.lines.filter(l => l.field === 'productName').map(l => l.text).join(''), '🌗'.repeat(20));
  const long = layoutBrand({ ...brand, name: '아'.repeat(500) }, box, measure);
  assert.ok(long.issues.some(i => i.path === 'brand.name'));
  assert.ok(layoutBrand(brand, { width: 1, height: 5 }, measure).issues.length > 0);
});

test('S010 첫 구간 검수와 재현 예제', async () => {
  assert.ok(existsSync('tools/check-project.mjs'), '예제 프로젝트 검수 도구가 필요합니다.');
  const { checkProject, compareExamples } = await import('../../tools/check-project.mjs');
  const text = name => readFileSync('fixtures/projects/' + name + '.json', 'utf8');
  const normal = checkProject(text('mac-default'), 'standard');
  const v2 = checkProject(text('mac-reference'), 'v2');
  assert.equal(normal.ok && v2.ok, true);
  assert.deepEqual(normal.profile, { width: 1920, height: 1080, fps: 60, duration: 15, frameCount: 900 });
  assert.equal(v2.profile.fps, 120);
  assert.equal(v2.profile.frameCount, 2492);
  assert.equal(v2.reference.archive, json('reference/manifest.json').archive.sha256);
  assert.equal(v2.reference.frames.length, 11);
  assert.ok(v2.reference.frames.every(path => existsSync(path)));
  assert.equal(checkProject(text('mac-reference'), 'standard').ok, false);
  assert.equal(checkProject(text('mac-default'), 'v2').ok, false);
  assert.equal(checkProject('bad json', 'standard').issues[0].path, '$');
  const report = compareExamples();
  assert.deepEqual(report.differences.frameCount, [900, 2492]);
  assert.deepEqual(report.differences.fps, [60, 120]);
  assert.deepEqual(report.differences.duration, [15, 2492 / 120]);
  assert.deepEqual(json('evidence/projects.json'), report);
});
