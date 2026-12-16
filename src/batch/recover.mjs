import { lstat,realpath } from 'node:fs/promises';
import { child } from '../export/paths.mjs';
import { hashFile } from '../export/job.mjs';
import { jobKey,planKey,version } from './identity.mjs';
import { statuses,log } from './states.mjs';
import { validName } from './preview.mjs';

export async function checkedPath(folder,job,file) {
  const [dir,leaf,...rest]=file.path.split('/');
  if (rest.length || !dir.startsWith(job.name+'-') || !/^[a-zA-Z0-9_-]{6}$/.test(dir.slice(job.name.length+1)) ||
    leaf!==job.name+'.'+file.format || !job.project.output.formats.includes(file.format) || file.verification?.ok!==true) {
    throw Error('잘못된 결과 항목입니다.');
  }
  const path=child(child(folder,dir),leaf);
  const info=await lstat(path);
  if (!info.isFile() || info.size!==file.bytes || await realpath(path)!==path || await hashFile(path)!==file.sha256) {
    throw Error('결과 파일이 변경되었습니다. 대기열을 다시 불러오세요.');
  }
  return path;
}

export async function restoreQueue(manifest,folder) {
  const q=structuredClone(manifest);
  if (q.version!==version) throw Error('생성기 버전이 다릅니다. 현재 편집기로 새 목록을 만드세요.');
  if (!Array.isArray(q.jobs) || !q.jobs.length || q.jobs.length>500 || q.id!==planKey(q.jobs) ||
    new Set(q.jobs.map(j=>j.id)).size!==q.jobs.length) throw Error('대기열 식별자가 일치하지 않습니다.');
  for (const j of q.jobs) {
    if (jobKey(j.project)!==j.id || !validName(j.name) || !statuses.includes(j.status) ||
      !Array.isArray(j.files) || !Array.isArray(j.history) || !Array.isArray(j.lines) ||
      !j.lines.every(n=>Number.isSafeInteger(n) && n>0) || !Number.isSafeInteger(j.attempt) || j.attempt<0) {
      throw Error('저장된 프로젝트 또는 작업 키가 변경되었습니다.');
    }
    const good=[];
    const receipts=j.status==='running' && Array.isArray(j.publishing)?j.publishing:[];
    for (const file of [...j.files,...receipts]) {
      try {
        await checkedPath(folder,j,file);
        if (!good.some(f=>f.format===file.format)) good.push(file);
      } catch (e) {
        if (e.code && e.code!=='ENOENT' && e.code!=='ENOTDIR') throw e;
      }
    }
    j.files=good;
    delete j.publishing;
    if (j.status==='running' && good.length===j.project.output.formats.length) {
      log(j,'complete');
    } else if (j.status==='running' || (j.status==='complete' && good.length!==j.project.output.formats.length)) {
      log(j,'pending',j.status==='running'?'이전 실행이 중단되었습니다.':'없거나 손상된 형식만 다시 만듭니다.');
    }
  }
  q.state=q.jobs.some(j=>j.status==='pending')?'paused':'done';
  delete q.reason;
  return q;
}
