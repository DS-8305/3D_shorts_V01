import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { lstat,mkdir,readFile,readdir,realpath } from 'node:fs/promises';
import { join } from 'node:path';
import { child } from '../src/export/paths.mjs';
import { digest } from '../src/batch/identity.mjs';
import { parseBatch } from '../src/batch/import.mjs';
import { expandBatch } from '../src/batch/expand.mjs';
import { previewBatch,freeSpace } from '../src/batch/preview.mjs';
import { controlQueue } from '../src/batch/controls.mjs';
import { renderJob,runQueue } from '../src/batch/queue.mjs';
import { checkpoint,readCheckpoint } from '../src/batch/checkpoint.mjs';
import { checkedPath,restoreQueue } from '../src/batch/recover.mjs';
import { counts,reason } from '../src/batch/states.mjs';
import { writeReport,summarizeBatch } from '../src/batch/report.mjs';

const idPattern=/^[a-f0-9]{24}$/;
const folderName=id=>'batch-'+id;
const assertId=id=>{if (typeof id!=='string' || !idPattern.test(id)) throw Error('대기열 번호를 확인하세요.');};

async function planFor(session,body,missing) {
  const {rows,issues}=parseBatch(body.text,body.format,body.base);
  const plan=expandBatch(rows,body.mode);
  const preview=previewBatch(plan,{freeBytes:await freeSpace(session.root),missing});
  preview.issues.unshift(...issues.map(({line,message})=>({lines:[line],message})));
  return {plan,preview};
}

function snapshot(handle) {
  if (!handle) return null;
  const q=handle.queue;
  return {id:q.id,state:q.state,reason:q.reason,busy:handle.busy,folder:folderName(q.id),counts:counts(q),
    jobs:q.jobs.map(({id,lines,name,project,status,attempt,history,progress,files})=>({
      id,lines,name,product:project.product.id,label:project.brand.productName,status,attempt,
      progress,files,last:history.at(-1),
    }))};
}

async function list(root) {
  const entries=await readdir(root,{withFileTypes:true}).catch(e=>{if (e.code==='ENOENT') return [];throw e;});
  const items=[];
  for (const entry of entries) {
    if (!entry.isDirectory() || !/^batch-[a-f0-9]{24}$/.test(entry.name)) continue;
    const record=join(root,entry.name,'queue.json');
    const info=await lstat(record).catch(()=>null);
    if (info?.isFile()) items.push({id:entry.name.slice(6),updated:info.mtimeMs});
  }
  return items.sort((a,b)=>b.updated-a.updated);
}

// A local IPC name belongs to one editor process. Windows and Linux reclaim
// it on forced exit, so a crash does not leave a stale lock file in exports.
async function reserve(root) {
  const key='shorts-'+digest(process.platform==='win32'?root.toLowerCase():root).slice(0,24);
  const name=process.platform==='win32'?'\\\\.\\pipe\\'+key:
    process.platform==='linux'?'\0'+key:join(tmpdir(),key+'.sock');
  const lock=createServer(socket=>socket.destroy());
  await new Promise((resolve,reject)=>{
    lock.once('error',e=>reject(e.code==='EADDRINUSE'?Error('다른 편집기가 일괄 제작 중입니다.'):e));
    lock.listen(name,resolve);
  });
  return ()=>lock.close();
}

async function openQueue(root,id,plan) {
  assertId(id);
  const dir=child(root,folderName(id));
  if (plan) {
    try {
      await mkdir(dir);
      await checkpoint(dir,plan);
      return {dir,queue:plan};
    } catch (e) { if (e.code!=='EEXIST') throw e; }
  }
  if (!(await lstat(dir)).isDirectory() || await realpath(dir)!==dir) throw Error('결과 폴더가 변경되었습니다.');
  const saved=await readCheckpoint(dir);
  if (saved.id!==id) throw Error('다른 대기열의 기록입니다.');
  return {dir,queue:await restoreQueue(saved,dir)};
}

async function update(session,action,body,missing) {
  const current=session.batch;
  if (session.closed || session.current?.busy) throw Error('단일 내보내기가 끝난 뒤 다시 시도하세요.');
  assertId(body.id);
  if (current?.busy) {
    if (body.id===current.queue.id && ['start','restore','resume'].includes(action)) return snapshot(current);
    throw Error('진행 중인 일괄 제작을 먼저 멈추세요.');
  }
  let plan;
  if (action==='start') {
    const checked=await planFor(session,body,missing);
    if (checked.preview.issues.length || !checked.plan.jobs.length || body.id!==checked.plan.id) {
      throw Error('목록과 출력 조건을 다시 확인하세요.');
    }
    plan=checked.plan;
  } else if (action!=='restore' && current?.queue.id!==body.id) throw Error('대기열을 다시 불러오세요.');
  await mkdir(session.root,{recursive:true});
  const root=await realpath(session.root);
  const release=await reserve(root);
  let handedOff=false;
  try {
    const handle=await openQueue(root,body.id,plan);
    const {queue,dir}=handle;
    if (action==='retry' || action==='stop') controlQueue(queue,action,body.ids);
    const selected=action==='retry'?body.ids:undefined;
    const waiting=queue.jobs.filter(j=>j.status==='pending' && (!selected || selected.includes(j.id)));
    const start=!['restore','stop'].includes(action) && waiting.length>0;
    if (start) {
      const remaining=waiting.map(j=>{
        const project=structuredClone(j.project);
        project.output.formats=project.output.formats.filter(f=>!j.files.some(file=>file.format===f));
        return {...j,project};
      });
      const check=previewBatch({jobs:remaining},{freeBytes:await freeSpace(dir),missing});
      if (check.issues.length) throw Error(check.issues[0].message);
    }
    if (session.closed) throw Error('종료된 편집기입니다.');
    handle.busy=start;
    if (!start) {
      await checkpoint(dir,queue);
      await writeReport(dir,queue);
      session.batch=handle;
    } else {
      const stop=new AbortController();
      handle.cancel=()=>stop.abort();
      session.batch=handle;
      handle.done=runQueue(queue,renderJob(dir),stop.signal,q=>checkpoint(dir,q),selected)
        .then(()=>writeReport(dir,queue))
        .catch(error=>{queue.state='held';queue.reason=reason(error);})
        .finally(()=>{handle.busy=false;release();});
      handedOff=true;
    }
    return snapshot(handle);
  } finally {if (!handedOff) release();}
}

export async function serveBatch(session,action,body,res,json,formats) {
  const send=value=>json(200,value);
  if (action==='status') return send(snapshot(session.batch));
  if (action==='list') return send(await list(session.root));
  if (action==='preview') return send((await planFor(session,body,formats(await session.tools()))).preview);
  if (['start','restore','resume','retry','stop'].includes(action) && !(action==='stop' && session.batch?.busy)) {
    // Queue changes are serialized. A double submit observes the first handle.
    const change=(session.changing??Promise.resolve()).catch(()=>{}).then(async()=>
      update(session,action,body,formats(await session.tools())));
    session.changing=change;
    try {return send(await change);}
    finally {if (session.changing===change) session.changing=null;}
  }
  const handle=session.batch;
  if (!handle || body.id!==handle.queue.id) throw Error('대기열을 다시 불러오세요.');
  if (['pause','cancel','stop'].includes(action)) {
    controlQueue(handle.queue,action);
    return send(snapshot(handle));
  }
  if (action==='report') return send(summarizeBatch(handle.queue));
  if (action==='file' || action==='project') {
    const job=handle.queue.jobs.find(j=>j.id===body.job);
    if (job && action==='project') return send(job.project);
    const file=job?.files.find(f=>f.format===body.format);
    if (!file) throw Error('결과 파일을 찾을 수 없습니다.');
    const path=await checkedPath(handle.dir,job,file);
    const data=await readFile(path);
    res.writeHead(200,{'Content-Type':'application/octet-stream'});
    return res.end(data);
  }
  throw Error('알 수 없는 대기열 작업입니다.');
}
