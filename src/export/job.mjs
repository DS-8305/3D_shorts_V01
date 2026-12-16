import { constants,createReadStream } from 'node:fs';
import { copyFile,realpath,stat,unlink,rmdir,writeFile } from 'node:fs/promises';
import { basename,relative,sep } from 'node:path';
import { createHash,randomUUID } from 'node:crypto';
import { copyIssues,copyHint } from '../brand/preflight.js';
import { parseProject } from '../project/schema.js';
import { resolveProfile } from '../project/profile.js';
import { child,createFolders,safeName } from './paths.mjs';

export async function hashFile(path) {
  const hash=createHash('sha256');
  for await (const bytes of createReadStream(path)) hash.update(bytes);
  return hash.digest('hex');
}

export async function prepareExport(input,folder,requested={}) {
  const project=parseProject(input);
  if (Array.isArray(project)) throw new TypeError(project.map(i=>i.path+' '+i.hint).join('\n'));
  const [issue]=copyIssues(project);
  if (issue) throw new Error(copyHint(issue));
  const options=Array.isArray(requested) ? {formats:requested} : requested;
  const list=options.formats ?? project.output.formats;
  if (!Array.isArray(list) || !list.length || !list.every(k=>['html','mp4','png'].includes(k))
    || new Set(list).size!==list.length) throw new TypeError('html, mp4, png 중 필요한 형식을 한 번씩 선택하세요.');
  const formats=Object.freeze([...list]);
  const profile=resolveProfile(project.output,project.direction.duration);
  const name=safeName(options.name ?? project.brand.productName);
  const {root,directory,work}=await createFolders(folder,name);
  const results=[],temporary=new Set();
  let closed=false;
  async function check() {
    if (closed || await realpath(directory)!==directory || await realpath(work)!==work) {
      throw new Error('작업 폴더가 변경되었거나 닫혔습니다.');
    }
  }
  async function scratch(extension) {
    await check();
    if (!/^[a-z0-9]{1,8}$/.test(extension)) throw new TypeError('임시 파일 확장자 오류');
    const path=child(work,randomUUID()+'.'+extension);
    temporary.add(path);
    return path;
  }
  async function save(format,content,details={},suffix='') {
    if (!formats.includes(format) || !/^(?:-[a-z0-9-]+)?$/.test(suffix)) {
      throw new TypeError('요청한 결과 형식을 확인하세요.');
    }
    await check();
    const dest=child(directory,name+suffix+'.'+format);
    let file=content;
    if (Buffer.isBuffer(content)) {
      file=await scratch(format);
      await writeFile(file,content,{flag:'wx'});
    }
    if (!temporary.has(file) || await realpath(file)!==file) throw new Error('이 작업에서 만든 파일만 저장할 수 있습니다.');
    const {size}=await stat(file);
    if (!size) throw new Error('빈 파일은 결과로 저장할 수 없습니다.');
    const sha256=await hashFile(file);
    const item={...details,format,path:relative(root,dest).split(sep).join('/'),bytes:size,sha256};
    // A batch can reconcile this verified file even if the next checkpoint fails.
    await options.beforePublish?.(item);
    await copyFile(file,dest,constants.COPYFILE_EXCL);
    results.push(item);
    return item;
  }
  async function close() {
    if (closed) return;
    await check();
    for (const path of temporary) {
      try { await unlink(path); }
      catch (e) { if (e.code!=='ENOENT') throw e; }
    }
    await rmdir(work);
    closed=true;
  }
  return {id:basename(directory),name,root,directory,work,project,profile,formats,results,scratch,save,close};
}
