import { copyIssues,copyHint } from '../brand/preflight.js';
import { parseBatch } from '../batch/import.mjs';
import { addEntry,readEntries,showPreview } from './batch-preview.js';
import { showResults,viewFile } from './results.js';
import { download } from './library.js';

const el=id=>document.getElementById(id);
export function bindQueue({read,pause,load}) {
  const dialog=el('batchDialog'),editor=el('batchEditor'),tracker=el('batchTracker');
  const file=el('batchFile'),history=el('batchHistory'),error=el('batchError');
  const token=document.querySelector('meta[name="studio-session"]')?.content;
  const formats=[...el('batchTypes').querySelectorAll('input')];
  const start=el('startBatch');
  let base,preview,q,timer,revision=0,line=0,busy=false;
  async function api(action,data={}) {
    const response=await fetch('/api/batch/'+action,{method:'POST',body:JSON.stringify(data),
      headers:{'Content-Type':'application/json','X-Studio-Token':token}});
    if (!response.ok) throw Error((await response.json()).error);
    return action==='file'?response.blob():response.json();
  }
  function warn(e) {error.textContent=e.message;}
  function reset() {
    revision++;
    preview=null;
    start.disabled=true;
    el('batchPreview').hidden=true;
    el('batchHint').textContent='수량 확인 후 시작할 수 있습니다.';
    error.textContent='';
    for (const row of el('batchRows').children) row.classList.remove('invalid');
    el('batchModeNote').textContent=el('batchMode').value==='all'?'상품명과 문구는 각 상품에 유지됩니다.':'같은 요청은 한 번만 제작합니다.';
  }
  function toggleMore() {el('batchRows').classList.toggle('more',el('batchMore').checked);}
  function append(entry={line:line+1,values:{}}) {
    line=Math.max(line,entry.line);
    addEntry(entry,base,reset);
    reset();
  }
  function input() {
    const project=structuredClone(base);
    project.output.formats=formats.filter(f=>f.checked).map(f=>f.value);
    if (!project.output.formats.length) throw Error('형식을 하나 이상 선택하세요.');
    return {base:project,text:readEntries(),mode:el('batchMode').value,format:'table'};
  }
  async function check() {
    reset();
    const request=revision;
    try {
      const batch=input();
      const v=await api('preview',batch);
      if (request!==revision) return;
      if (!v.issues.length) {
        const {rows}=parseBatch(batch.text,batch.format,batch.base);
        const byLine=new Map(rows.map(r=>[r.line,r.project]));
        for (const item of v.items) {
          const p=byLine.get(item.lines[0]);
          for (const issue of copyIssues({...p,output:{...p.output,aspect:item.aspect}})) {
            v.issues.push({lines:item.lines,message:copyHint(issue)});
          }
        }
      }
      showPreview(v);
      if (v.issues.length || !v.ads) {
        el('batchHint').textContent='표시된 행을 고치고 다시 확인하세요.';
        return;
      }
      preview=v;
      start.disabled=false;
      el('batchHint').textContent='같은 목록의 검증된 결과는 재사용합니다.';
    } catch(e) {if (request===revision) warn(e);}
  }
  function showTracker(on) {
    editor.hidden=on;
    tracker.hidden=!on;
    el('batchSetup').setAttribute('aria-pressed',String(!on));
    el('batchMonitor').setAttribute('aria-pressed',String(on));
    error.textContent='';
  }
  async function loadHistory() {
    const items=await api('list');
    history.replaceChildren();
    for (const item of items) history.add(new Option(new Date(item.updated).toLocaleString('ko-KR')+' · '+item.id.slice(0,8),item.id));
    if (q && items.some(i=>i.id===q.id)) history.value=q.id;
    if (!items.length) history.add(new Option('저장된 기록 없음',''));
    el('restoreBatch').disabled=!items.length || !!q?.busy;
  }
  async function openResult(id,job,f) {
    try {viewFile(await api('file',{id,job,format:f.format}),f);}
    catch(e) {warn(e);}
  }
  async function editResult(id,job) {
    try {
      const project=await api('project',{id,job});
      dialog.close();
      load(project);
    } catch(e) {warn(e);}
  }
  function render(next) {
    clearTimeout(timer);
    q=next;
    showResults(q,openResult,editResult);
    el('restoreBatch').disabled=!history.value || !!q?.busy;
    if (dialog.open && q?.busy) timer=setTimeout(refresh,750);
  }
  async function refresh() {
    try {
      const next=await api('status');
      if (!busy) render(next);
    } catch(e) {warn(e);}
  }
  async function action(name,body) {
    if (busy) return;
    busy=true;
    clearTimeout(timer);
    error.textContent='';
    if (!tracker.hidden) el('batchState').textContent='요청 처리 중…';
    try {
      const next=await api(name,body??{id:q.id});
      showTracker(true);
      render(next);
      if (['start','restore'].includes(name)) await loadHistory();
    } catch(e) {render(q);warn(e);}
    finally {
      busy=false;
      if (q?.busy && dialog.open) {clearTimeout(timer);timer=setTimeout(refresh,600);}
    }
  }
  el('batch').onclick=async()=>{
    pause();
    base=structuredClone(read());
    dialog.showModal();
    const reference=base.direction.duration==='v2';
    el('batchOffline').hidden=!!token && !reference;
    error.textContent='';
    if (!token || reference) {
      if (token) el('batchOffline').textContent='일반 광고로 전환한 다음 일괄 제작을 여세요.';
      editor.hidden=tracker.hidden=el('batchSetup').hidden=el('batchMonitor').hidden=true;
      return;
    }
    el('batchSetup').hidden=el('batchMonitor').hidden=false;
    showTracker(false);
    el('batchProfile').textContent=base.direction.duration+'초　'+base.output.fps+' fps　'+base.output.size.toUpperCase();
    if (base.photo || base.story) el('batchProfile').textContent+=' · 사진은 현재 상품에만 적용';
    for (const f of formats) f.checked=base.output.formats.includes(f.value);
    const entries=readEntries();
    el('batchRows').replaceChildren();
    if (entries.length) entries.forEach(append);
    else append();
    try {
      await refresh();
      await loadHistory();
      if (q) showTracker(true);
    } catch(e) {warn(e);}
  };
  el('closeBatch').onclick=()=>dialog.close();
  dialog.onclose=()=>{clearTimeout(timer);reset();};
  el('batchSetup').onclick=()=>showTracker(false);
  el('batchMonitor').onclick=async()=>{
    showTracker(true);
    await refresh();
    try {await loadHistory();} catch(e) {warn(e);}
  };
  el('importBatch').onclick=()=>file.click();
  file.onchange=async()=>{
    const source=file.files[0];
    if (!source) return;
    file.value='';
    reset();
    try {
      if (source.size>1024**2) throw Error('입력 파일을 1 MiB 이내로 나누세요.');
      const format=source.name.split('.').at(-1).toLowerCase();
      const {entries,issues}=parseBatch(await source.text(),format,base);
      const structural=issues.find(i=>!entries.some(e=>e.line===i.line) || i.message.startsWith('항목 이름'));
      if (structural) throw Error(structural.line+'행 · '+structural.message);
      el('batchRows').replaceChildren();
      line=0;
      entries.forEach(append);
      el('batchMore').checked=entries.some(e=>e.values.name || String(e.values.seed??''));
      toggleMore();
      await check();
    } catch(e) {warn(e);}
  };
  el('addBatch').onclick=()=>{append();el('batchRows').lastChild.scrollIntoView({block:'nearest'});};
  editor.addEventListener('input',e=>{if (e.target!==el('batchMore') && e.target!==file) reset();});
  el('batchMore').onchange=toggleMore;
  el('checkBatch').onclick=check;
  start.onclick=async()=>{
    if (!preview || busy) return;
    start.disabled=true;
    try {await action('start',{...input(),id:preview.id});}
    catch(e) {warn(e);}
    finally {start.disabled=!preview;}
  };
  el('restoreBatch').onclick=()=>action('restore',{id:history.value});
  for (const name of ['pause','cancel','stop','resume']) el(name+'Batch').onclick=()=>action(name);
  el('retryBatch').onclick=()=>action('retry',{id:q.id,
    ids:[...el('batchJobs').querySelectorAll(':checked')].map(item=>item.value)});
  el('reportBatch').onclick=async()=>{
    try {
      const data=await api('report',{id:q.id});
      download(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'batch-'+q.id+'.json');
    } catch(e) {warn(e);}
  };
}
