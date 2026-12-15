import { download } from './library.js';
import { element } from './batch-preview.js';

const el=id=>document.getElementById(id);
const names={pending:'대기',running:'진행',complete:'완료',failed:'실패',cancelled:'취소',
  ready:'준비',paused:'일시 정지',pausing:'정지 중',held:'제작 보류',done:'처리 종료',
  prepare:'준비',poster:'포스터',capture:'장면 출력',encode:'영상 변환',verify:'파일 검사'};

export function showResults(q,open,edit) {
  el('batchLive').hidden=!q;
  el('reportBatch').disabled=!q;
  if (!q) return;
  const {complete,failed,cancelled,pending}=q.counts;
  const done=complete+failed+cancelled;
  const percent=100*done+q.jobs.reduce((sum,j)=>sum+(j.progress?.percent||0),0);
  el('batchProgress').value=percent/q.jobs.length;
  el('batchState').textContent=names[q.state]+' · '+done+' / '+q.jobs.length+'건';
  el('batchTotals').textContent='완료 '+complete+'　실패 '+failed+'　취소 '+cancelled+'　대기 '+pending;
  el('batchPath').textContent='저장 위치　'+q.folder+'/index.html · 결과 폴더 전체를 함께 옮기세요.';
  const list=el('batchJobs');
  const checked=new Set([...list.querySelectorAll(':checked')].map(e=>e.value));
  const rows=q.jobs.map(j=>{
    const row=element('div','','batchJob');
    row.dataset.status=j.status;
    const title=element('span');
    title.append(element('b',j.lines.join(', ')+'행 · '+j.label),element('small',j.name+' · '+j.attempt+'회'));
    const label=element('label',names[j.progress?.phase??j.status]+(j.progress?' '+j.progress.percent+'%':''));
    if (!q.busy && ['failed','cancelled'].includes(j.status)) {
      const input=element('input');
      input.type='checkbox';
      input.value=j.id;
      input.checked=checked.has(j.id);
      label.prepend(input);
    }
    row.append(title,label);
    const files=element('div','','batchBar');
    for (const file of j.files) {
      const button=element('button',file.format.toUpperCase());
      button.title=file.path;
      button.onclick=()=>open(q.id,j.id,file);
      files.append(button);
    }
    const restore=element('button','편집');
    restore.title='이 광고의 제작 설정을 편집기에서 열기';
    restore.onclick=()=>edit(q.id,j.id);
    files.append(restore);
    row.append(files);
    if (j.last?.error && !j.progress) {
      const hint=j.status==='failed'?' · 설정과 저장 공간을 확인하고 이 항목을 선택해 재시도하세요.':'';
      row.append(element('small',j.last.error+hint,'batchWarning'));
    }
    return row;
  });
  list.replaceChildren(...rows);
  el('resumeBatch').hidden=q.busy || !pending;
  el('retryBatch').hidden=q.busy || !failed && !cancelled;
  el('stopBatch').hidden=(!q.busy && !pending) || q.state==='pausing';
  el('cancelBatch').hidden=!q.busy;
  el('pauseBatch').hidden=!q.busy || q.state==='pausing';
  if (q.reason) el('batchError').textContent=q.reason;
}

export function viewFile(blob,file) {
  const name=file.path.split('/').at(-1);
  if (file.format==='html') return download(blob,name);
  const video=file.format==='mp4';
  const media=element(video?'video':'img');
  const url=URL.createObjectURL(blob.slice(0,blob.size,video?'video/mp4':'image/png'));
  media.src=url;
  if (video) media.controls=true;
  else media.alt=name;
  const dialog=el('resultDialog');
  el('resultTitle').textContent=name;
  el('resultSave').href=url;
  el('resultSave').download=name;
  el('resultView').replaceChildren(media);
  el('closeResult').onclick=()=>dialog.close();
  dialog.onclose=()=>{el('resultView').replaceChildren();URL.revokeObjectURL(url);};
  dialog.showModal();
}
