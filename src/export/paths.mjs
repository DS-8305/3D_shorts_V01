import { basename,dirname,join,resolve } from 'node:path';
import { mkdir,mkdtemp,realpath } from 'node:fs/promises';

export function safeName(input) {
  if (typeof input!=='string' || !input.trim()) throw new TypeError('제품명 또는 파일 이름을 입력하세요.');
  const value=input.normalize('NFC').trim();
  // Reject paths before replacing punctuation in a human-readable label.
  if (/^[\\/]|^[a-z]:|(?:^|[\\/])\s*\.{1,2}\s*(?:[\\/]|$)/i.test(value)) {
    throw new RangeError('저장 위치를 바꾸는 파일 이름은 사용할 수 없습니다.');
  }
  let name=value.replace(/[<>:"/\\|?*\x00-\x1f]+/g,'_').replace(/\s+/g,' ');
  name=Array.from(name).slice(0,46).join('').replace(/[ .]+$/,'');
  if (!name) throw new RangeError('사용할 수 있는 파일 이름을 입력하세요.');
  if (/^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?: *\.|$)/i.test(name)) name='_'+name;
  return name;
}

export function child(folder,name) {
  const path=join(folder,name);
  if (dirname(path)!==folder || basename(path)!==name || /[\\/:]/.test(name)) {
    throw new RangeError('작업 폴더 바깥의 경로입니다.');
  }
  return path;
}

export async function createFolders(folder,name) {
  if (typeof folder!=='string' || !folder.trim()) throw new TypeError('저장할 폴더를 지정하세요.');
  await mkdir(resolve(folder),{recursive:true});
  const root=await realpath(folder);
  const directory=await mkdtemp(child(root,name+'-'));
  const work=child(directory,'.work');
  await mkdir(work);
  return {root,directory,work};
}
