import { readFileSync } from 'node:fs';
import { decodeProject } from '../src/project/codec.js';
import { resolveProfile } from '../src/project/profile.js';
import { manifest, verified, writeReport } from './reference.mjs';

export function checkProject(text, mode) {
  const project = decodeProject(text);
  if (Array.isArray(project)) return { ok: false, issues: project };
  const actual = project.direction.duration === 'v2' ? 'v2' : 'standard';
  if (mode !== undefined && mode !== actual) {
    return { ok: false, issues: [{
      path: 'direction.duration', reason: '프로젝트와 검사 모드가 다릅니다.',
      hint: actual + ' 모드를 사용하세요.',
    }] };
  }
  const report = {
    ok: true, mode: actual, product: project.product.id, seed: project.seed,
    profile: resolveProfile(project.output, project.direction.duration),
  };
  if (actual === 'v2') {
    const shots = JSON.parse(readFileSync('evidence/reference/shots.json', 'utf8'));
    if (shots.archive !== manifest.archive.sha256 || shots.frames.length !== 11) {
      throw Error('V2 기준 프레임 목록을 확인하세요.');
    }
    for (const frame of shots.frames) verified(frame, '.');
    report.reference = { archive: shots.archive, frames: shots.frames.map(f => f.path) };
  }
  return report;
}

export function compareExamples() {
  const check = (name, mode) => {
    const text = readFileSync('fixtures/projects/' + name + '.json', 'utf8');
    const report = checkProject(text, mode);
    if (!report.ok) throw Error(JSON.stringify(report.issues));
    return report;
  };
  const standard = check('mac-default', 'standard');
  const v2 = check('mac-reference', 'v2');
  const differences = {};
  for (const [key, value] of Object.entries(standard.profile)) {
    if (value !== v2.profile[key]) differences[key] = [value, v2.profile[key]];
  }
  return { standard, v2, differences };
}

if (import.meta.main) {
  const [path, mode] = process.argv.slice(2);
  if (path) {
    const result = checkProject(readFileSync(path, 'utf8'), mode);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ok) process.exitCode = 1;
  } else {
    const report = compareExamples();
    writeReport('evidence/projects.json', report);
    console.table({ standard: report.standard.profile, v2: report.v2.profile });
    console.log('evidence/projects.json');
  }
}
