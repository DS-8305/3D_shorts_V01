import { aspects,sizes,rates,resolveProfile } from '../project/profile.js';
import { createStudio } from '../engine/studio.js';
import { createFrameReader } from '../player/capture.js';
import { fillPlayer } from '../player/serialize.js';
import { copyIssues,copyHint } from '../brand/preflight.js';
import { timeAt } from '../project/clock.js';

const el=id=>document.getElementById(id);
const phases={prepare:'준비 중',poster:'포스터 저장 중',capture:'프레임 캡처 중',encode:'영상 인코딩 중',
  verify:'파일 검사 중',complete:'완료',cancelled:'취소됨',failed:'실패'};
const delay=ms=>new Promise(r=>setTimeout(r,ms));

export function bindExport({read,pause,offlinePlayer,worker}) {
  const token=document.querySelector('meta[name="studio-session"]')?.content;
  const dialog=el('exportDialog'),start=el('submitExport'),cancel=el('cancelExport');
  const inputs=[...dialog.querySelectorAll('.exportTypes input')];
  const urls=[];
  let busy=false,info,jobId,snapshot,measuring=false;
  for (const [id,list] of [['exportAspect',aspects],['exportSize',sizes],['exportFps',rates]]) {
    for (const value of list) el(id).add(new Option(String(value).toUpperCase(),value));
  }
  async function api(action,body={}) {
    const response=await fetch('/api/'+action,{
      method:'POST',headers:{'Content-Type':'application/json','X-Studio-Token':token},body:JSON.stringify(body),
    });
    if (!response.ok) throw new Error((await response.json()).error);
    return action==='file' ? response.blob() : response.json();
  }
  function status(state,message) {
    el('exportStatus').dataset.state=state;
    el('exportStatus').textContent=message;
  }
  function resetFiles() {
    while (urls.length) URL.revokeObjectURL(urls.pop());
    el('exportFiles').replaceChildren();
  }
  function download(blob,name,anchor) {
    const url=URL.createObjectURL(blob);
    urls.push(url);
    const link=anchor || document.createElement('a');
    link.href=url;
    link.download=name;
    if (!anchor) link.click();
  }
  function settings() {
    const project=structuredClone(snapshot);
    Object.assign(project.output,{aspect:el('exportAspect').value,size:el('exportSize').value,fps:Number(el('exportFps').value)});
    const formats=inputs.filter(input=>input.checked).map(input=>input.value);
    const profile=resolveProfile(project.output,project.direction.duration);
    const poster={title:el('posterTitle').value,guides:el('posterGuides').checked};
    if (el('posterMode').value!=='auto' && formats.includes('png')) poster.frame=el('posterFrame').valueAsNumber;
    return {project,profile,requested:{formats,folder:el('exportFolder').value.trim(),poster}};
  }
  function refresh() {
    const {project,profile,requested}=settings();
    const {width,height,frameCount,fps}=profile;
    const field=el('posterFrame'),mode=el('posterMode').value;
    field.disabled=mode!=='manual';
    field.max=frameCount-1;
    if (mode!=='manual') field.value=mode==='auto' ? '' :
      Math.min(frameCount-1,Math.round(el('seek').valueAsNumber*fps/snapshot.output.fps));
    field.placeholder=mode==='auto' ? '자동' : '';
    el('posterSettings').hidden=!requested.formats.includes('png');
    el('estimateBox').hidden=!requested.formats.includes('mp4');
    el('exportSummary').textContent=snapshot.brand.productName+' · '+width+' × '+height+' · '+frameCount+'장';
    const [issue]=copyIssues(project);
    el('exportWarning').textContent=issue?copyHint(issue):'';
    el('exportWarning').hidden=!issue;
    start.disabled=busy || !info || !requested.formats.length || !!issue;
  }
  function measureReset() { el('estimateText').textContent='제작 시간 미측정'; }
  el('exportSettings').onchange=e=>{
    if (['exportSize','exportFps','exportAspect'].includes(e.target.id)) measureReset();
    refresh();
  };
  function pending(on) {
    busy=on;
    el('export').toggleAttribute('data-busy',on);
    el('exportSettings').disabled=on;
    el('exportLabel').textContent=on ? (measuring ? '측정 중' : '준비 중') : '내보내기';
    el('jobProgress').hidden=!on;
    start.hidden=on;
    cancel.hidden=!on || !token;
    cancel.disabled=!jobId;
    refresh();
  }
  async function open() {
    pause();
    dialog.showModal();
    if (busy) return;
    snapshot=read();
    const reference=snapshot.direction.duration==='v2';
    for (const [id,key] of [['exportAspect','aspect'],['exportSize','size'],['exportFps','fps']]) {
      el(id).value=snapshot.output[key];
      el(id).disabled=reference;
    }
    el('posterMode').value='auto';
    el('posterTitle').value='auto';
    el('posterGuides').checked=false;
    el('folderLabel').hidden=!token;
    measureReset();
    refresh();
    if (!info) {
      el('availability').textContent='사용할 수 있는 형식을 확인하고 있습니다.';
      el('exportSettings').disabled=true;
      try {
        info=token ? await api('info') : {
          root:'브라우저 다운로드 폴더',
          missing:{mp4:'MP4는 프로젝트에서 npm start로 로컬 편집기를 열면 사용할 수 있습니다.'},
        };
      } catch (error) { status('failed',error.message); return; }
      el('exportSettings').disabled=false;
    }
    for (const input of inputs) {
      input.disabled=Boolean(info.missing[input.value]);
      input.checked=!input.disabled && snapshot.output.formats.includes(input.value);
    }
    el('destination').textContent=info.root;
    el('availability').textContent=[...new Set(Object.values(info.missing).filter(Boolean))].join(' ');
    el('measureExport').disabled=reference;
    refresh();
  }
  function localFiles(result) {
    for (const item of result.files) {
      const button=document.createElement('button');
      button.textContent=item.format.toUpperCase()+' 다운로드';
      button.onclick=async()=>{
        try { download(await api('file',{id:result.id,format:item.format}),item.path.split('/').at(-1)); }
        catch (error) { status('failed',error.message); }
      };
      el('exportFiles').append(button);
    }
    status('complete','저장 완료 · '+result.files.length+'개 파일\n'+result.root+'/'+result.files[0].path.split('/')[0]);
  }
  function offlineFiles(project,{formats,poster}) {
    const name=project.brand.productName.replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').slice(0,64);
    const files=[];
    if (formats.includes('html')) {
      files.push(['html',new Blob([fillPlayer(offlinePlayer,project,worker)],{type:'text/html'})]);
    }
    if (formats.includes('png')) {
      const canvas=document.createElement('canvas');
      const studio=createStudio(canvas,project,'output');
      try {
        const {data}=createFrameReader(studio,canvas)({...poster,index:poster.frame ?? studio.heroFrame,
          automatic:poster.frame===undefined,png:true});
        files.push(['png',new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],{type:'image/png'})]);
      } finally { studio.dispose(); canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext(); }
    }
    for (const [format,blob] of files) {
      const a=document.createElement('a');
      a.textContent=format.toUpperCase()+' 다운로드';
      download(blob,name+'.'+format,a);
      el('exportFiles').append(a);
    }
    status('complete','파일이 준비됐습니다. 아래에서 다운로드하세요.');
  }
  async function submit(measure) {
    if (busy || !info) return;
    const {project,profile,requested}=settings();
    const [issue]=copyIssues(project);
    if (issue) return status('failed',copyHint(issue));
    measuring=measure;
    jobId=null;
    pending(true);
    if (!measure) resetFiles();
    el('exportProgress').value=0;
    status('busy',measure ? '두 장면의 처리 속도를 측정하고 있습니다.' : '내보내기 준비 중');
    try {
      if (requested.poster.frame!==undefined) timeAt(requested.poster.frame,profile);
      if (!token) return offlineFiles(project,requested);
      const handle=await api(measure ? 'measure':'export',{project,requested});
      jobId=handle.id;
      cancel.disabled=false;
      let data;
      do {
        await delay(300);
        data=await api('status',{id:jobId});
        if (!measuring && data.busy) {
          const {phase,percent,frames,total}=data.progress;
          const counter=phase==='capture' ? ' · '+frames+' / '+total+'장' : '';
          el('exportProgress').value=percent;
          el('exportLabel').textContent=percent+'%';
          status('busy',phases[phase]+' · '+percent+'%'+counter);
        }
      } while (data.busy);
      const result=data.result;
      if (result.status!=='complete') return status(result.status,result.error);
      if (result.stats) {
        const e=result.stats.estimate;
        el('estimateText').textContent=e.measured ?
          '약 '+e.minSeconds+'~'+e.maxSeconds+'초 · 여유 공간 '+Math.ceil(e.freeBytes/1024**2)+' MB\n'+
          '처리 속도 '+e.minRate.toFixed(1)+'~'+e.maxRate.toFixed(1)+'장/초' : '제작 시간 미측정';
        return status('measured','두 장면의 짧은 표본으로 계산한 예상치입니다.');
      }
      localFiles(result);
    } catch (error) { status('failed',error.message); }
    finally {
      pending(false);
      dialog.scrollTop=dialog.scrollHeight;
    }
  }
  start.onclick=()=>submit(false);
  el('measureExport').onclick=()=>submit(true);
  cancel.onclick=async()=>{
    cancel.disabled=true;
    try { await api('cancel',{id:jobId}); }
    catch (error) { status('failed',error.message); }
  };
  el('export').onclick=open;
  el('closeExport').onclick=()=>dialog.close();
  return async function startMovie() {
    if (busy) return open();
    el('exportFolder').value='';
    await open();
    if (!dialog.open || !info) return;
    if (info.missing.mp4) return status('failed',info.missing.mp4);
    for (const input of inputs) input.checked=input.value==='mp4';
    refresh();
    if (!start.disabled) await submit(false);
  };
}
