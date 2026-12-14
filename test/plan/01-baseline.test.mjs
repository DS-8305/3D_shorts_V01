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
