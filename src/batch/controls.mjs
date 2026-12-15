import { active,log } from './states.mjs';

export function controlQueue(queue,action,ids=[]) {
  const running=active.get(queue);
  if (action==='retry') {
    if (running || !Array.isArray(ids) || !ids.length) throw Error('멈춘 뒤 재시도할 항목을 선택하세요.');
    const selected=ids.map(id=>queue.jobs.find(j=>j.id===id));
    if (selected.some(j=>!['failed','cancelled'].includes(j?.status))) throw Error('실패·취소된 작업만 다시 시도할 수 있습니다.');
    for (const job of selected) job.status='pending';
    queue.state='paused';
  } else if (action==='stop') {
    for (const j of queue.jobs) if (j.status==='pending') log(j,'cancelled','대기 중 취소했습니다.');
    if (running) {
      queue.state='pausing';
      running.controller?.abort();
    } else queue.state='done';
  } else if (!running) throw Error('진행 중인 작업이 없습니다.');
  else if (action==='pause') queue.state='pausing';
  else if (action==='cancel' && running.controller) running.controller.abort();
  else throw Error('현재 항목과 작업 상태를 확인하세요.');
  return queue;
}
