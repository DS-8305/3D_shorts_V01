import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export const manifest = JSON.parse(readFileSync(new URL('../reference/manifest.json', import.meta.url)));
export const digest = data => createHash('sha256').update(data).digest('hex');

export function writeReport(path, data) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(data, null, 2) + '\n');
}

export function verified(file, root) {
  const data = readFileSync(root + '/' + file.path);
  if (digest(data) !== file.sha256) throw new Error('V2 해시 불일치 ' + file.path);
  return data;
}
