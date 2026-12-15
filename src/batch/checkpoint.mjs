import { randomUUID } from 'node:crypto';
import { readFile,realpath,rename,unlink,writeFile } from 'node:fs/promises';
import { child } from '../export/paths.mjs';

export async function atomic(folder,name,data) {
  const path=child(folder,name);
  const temp=child(folder,'.'+randomUUID()+'.tmp');
  try {
    await writeFile(temp,data,{flag:'wx',flush:true});
    await rename(temp,path);
  } catch (e) {
    if (e.code!=='EEXIST') await unlink(temp).catch(()=>{});
    throw e;
  }
}
export const checkpoint=(folder,q)=>atomic(folder,'queue.json',JSON.stringify(q,null,2)+'\n');
export async function readCheckpoint(folder) {
  const path=child(folder,'queue.json');
  if (await realpath(path)!==path) throw Error('진행 기록의 경로가 변경되었습니다.');
  return JSON.parse(await readFile(path,'utf8'));
}
