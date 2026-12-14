import { parseProject } from './schema.js';

export function decodeProject(text) {
  let raw;
  try {
    raw = JSON.parse(text);
  } catch {
    return [{ path: '$', reason: 'JSON을 읽을 수 없습니다.', hint: '따옴표와 괄호를 확인하세요.' }];
  }
  if (raw?.schemaVersion === 0) {
    // The test draft used video in place of output. Never discard conflicting data.
    if (Object.hasOwn(raw, 'output') || !Object.hasOwn(raw, 'video')) {
      return [{ path: 'video', reason: '초안 규격이 모호합니다.', hint: 'v0 예제의 video 항목을 확인하세요.' }];
    }
    const { video, ...rest } = raw;
    return parseProject({ ...rest, schemaVersion: 1, output: video });
  }
  if (raw?.schemaVersion !== 1) {
    return [{ path: 'schemaVersion', reason: '지원하지 않는 버전입니다.', hint: '원본을 보관하고 호환 버전을 사용하세요.' }];
  }
  return parseProject(raw);
}

export function encodeProject(project) {
  const checked = parseProject(project);
  if (Array.isArray(checked)) {
    throw new TypeError(checked.map(i => i.path + ' ' + i.hint).join('\n'));
  }
  return JSON.stringify(checked, null, 2) + '\n';
}
