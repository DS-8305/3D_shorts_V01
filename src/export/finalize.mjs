import { writeFile,unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { hashFile } from './job.mjs';
import { verifyArtifact } from './verify.mjs';

// All formats stay private until the last check succeeds.
export function staging(job) {
  const pending=[];
  async function save(format,content,details={},suffix='') {
    let file=content;
    if (Buffer.isBuffer(content)) {
      file=await job.scratch(format);
      await writeFile(file,content,{flag:'wx'});
    }
    const item={format,file,details,suffix};
    pending.push(item);
    return item;
  }
  return {...job,pending,save};
}

export async function finalize(job,pending,options) {
  const {signal}=options;
  for (const item of pending) {
    signal?.throwIfAborted();
    item.details.verification=await verifyArtifact(item.file,job.profile,item.format,options);
    if (!item.details.verification.ok) {
      throw new Error(item.details.verification.issues.map(i=>i.reason).join(' '));
    }
  }
  const files=[];
  try {
    for (const {format,file,details,suffix} of pending) {
      signal?.throwIfAborted();
      files.push(await job.save(format,file,details,suffix));
    }
    signal?.throwIfAborted();
    return files;
  } catch (e) {
    for (const item of files) {
      const path=join(job.root,item.path);
      if (await hashFile(path)===item.sha256) await unlink(path);
      job.results.splice(job.results.indexOf(item),1);
    }
    throw e;
  }
}
