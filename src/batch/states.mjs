import { failureHint } from '../export/messages.mjs';
export const statuses=['pending','running','complete','failed','cancelled'];
export const active=new WeakMap();

export function reason(error) {
  if (error?.code==='ENOSPC' || /ENOSPC|no space left|저장 공간이 부족/i.test(error?.message)) {
    return '저장 공간이 부족합니다. 공간을 확보하고 다시 시도하세요.';
  }
  const text=String(failureHint(error));
  // Do not put process output or machine-specific file paths in portable records.
  if (/[/\\]|[\r\n]|file:|[a-z]:/i.test(text)) {
    return '파일 처리에 실패했습니다. 저장 권한과 내보내기 도구를 확인하세요.';
  }
  return text.slice(0,200);
}

export function counts(queue) {
  const totals=Object.fromEntries(statuses.map(k=>[k,0]));
  for (const job of queue.jobs) totals[job.status]++;
  return totals;
}

export function log(job,status,error='',elapsedMs=0) {
  job.status=status;
  job.history.push({attempt:job.attempt,status,error,elapsedMs});
  delete job.progress;
}
