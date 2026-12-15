import assert from 'node:assert/strict';
import { readFile,realpath,lstat } from 'node:fs/promises';
import { resolve,relative,isAbsolute } from 'node:path';
import { createHash } from 'node:crypto';

export async function verifyLocal(folder='.') {
  const root=await realpath(folder);
  const manifest=JSON.parse(await readFile(resolve(root,'manifest.json'),'utf8'));
  assert.ok(manifest.files.length && new Set(manifest.files.map(f=>f.path)).size===manifest.files.length);
  for (const {path,bytes,sha256} of manifest.files) {
    const file=resolve(root,path);
    const rel=relative(root,file);
    assert.ok(!isAbsolute(rel) && !rel.startsWith('..') && !/[\\:]/.test(path));
    assert.ok((await lstat(file)).isFile() && (await realpath(file))===file,path);
    const data=await readFile(file);
    assert.equal(data.length,bytes,path);
    assert.equal(createHash('sha256').update(data).digest('hex'),sha256,path);
  }
  return manifest.files.length;
}
if (import.meta.main) console.log('SHA-256 OK ·',await verifyLocal(),'files');
