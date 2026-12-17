import { reconstruct } from './reconstruct.mjs';
import { analyzeView } from './vision.mjs';
import { readText } from './read-text.mjs';
import { failureHint } from '../src/export/messages.mjs';
import { serveBatch } from './batch-service.mjs';
import { randomUUID } from 'node:crypto';
import { lstat,mkdir,readFile,realpath } from 'node:fs/promises';
import { join,resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { parseProject } from '../src/project/schema.js';
import { resolveProfile } from '../src/project/profile.js';
import { child,safeName } from '../src/export/paths.mjs';
import { prepareExport } from '../src/export/job.mjs';
import { runExport } from '../src/export/run.mjs';
import { inspectTools } from './preflight.mjs';
import { benchmark } from './benchmark.mjs';

export function createExportSession({root='exports',tools}={}) {
  let capabilities;
  const session={
    root:resolve(root),token:randomUUID(),current:null,closed:false,
    tools:()=>capabilities ??= tools ? Promise.resolve(tools) : inspectTools(),
    async close() {
      session.closed=true;
      session.current?.cancel();
      await session.changing?.catch(()=>{});
      if (session.batch?.busy) session.batch.cancel();
      await Promise.all([session.current?.done,session.batch?.done]);
    },
  };
  return session;
}

export function availableFormats(tools) {
  const c=tools.checks;
  const render=c.browser && c.webgl2;
  return {
    html:'',
    png:render ? '' : 'Chrome 또는 Edge와 WebGL 2가 필요합니다.',
    mp4:!render ? 'Chrome 또는 Edge와 WebGL 2가 필요합니다.'
      : !c.ffmpeg || !c.h264 || !c.aac ? 'FFmpeg와 H.264·AAC 인코더가 필요합니다.'
      : !c.ffprobe ? 'FFprobe가 필요합니다.' : '',
  };
}

async function locationFor(session,folder) {
  await mkdir(session.root,{recursive:true});
  const base=await realpath(session.root);
  if (!folder) return base;
  const target=child(base,folder);
  try { await mkdir(target); }
  catch (e) { if (e.code!=='EEXIST') throw e; }
  if ((await lstat(target)).isSymbolicLink() || await realpath(target)!==target) {
    throw new Error('저장 폴더가 연결된 다른 위치를 가리킵니다.');
  }
  return target;
}

function validate(input,requested) {
  const project=parseProject(input);
  if (Array.isArray(project)) throw new TypeError(project.map(i=>i.path+' '+i.hint).join(' '));
  const {formats=project.output.formats,folder='',poster={},name}=structuredClone(requested);
  if (!Array.isArray(formats) || !formats.length || formats.some(f=>!['mp4','html','png'].includes(f))
    || new Set(formats).size!==formats.length) throw new Error('형식을 한 가지 이상 선택하세요.');
  if (typeof folder!=='string' || (folder && safeName(folder)!==folder)) throw new Error('저장 폴더 이름을 확인하세요.');
  if (name!==undefined) safeName(name);
  const profile=resolveProfile(project.output,project.direction.duration);
  if (!poster || typeof poster!=='object' || (poster.frame!==undefined &&
    (!Number.isInteger(poster.frame) || poster.frame<0 || poster.frame>=profile.frameCount))
    || (poster.title!==undefined && !['auto','on','off'].includes(poster.title))
    || (poster.guides!==undefined && typeof poster.guides!=='boolean')) throw new Error('포스터 설정을 확인하세요.');
  return {project,formats,folder,poster,name};
}

export function submitExport(session,input,requested={},measure=false) {
  if (session.closed) throw new Error('종료된 편집기입니다.');
  if (session.batch?.busy || session.changing) throw Error('일괄 제작이 멈춘 뒤 내보내세요.');
  const {project,formats,folder,poster,name}=validate(input,requested);
  const key=createHash('sha256').update(JSON.stringify({project,formats,folder,poster,name,measure})).digest('hex');
  if (session.current?.busy) {
    if (session.current.key===key) return session.current;
    throw Object.assign(Error('다른 작업이 진행 중입니다. 완료 후 다시 시도하세요.'),{code:'CONFLICT'});
  }
  const controller=new AbortController();
  const {signal}=controller;
  const handle={
    id:randomUUID(),key,busy:true,measure,cancel:()=>controller.abort(),
    progress:{phase:'prepare',percent:0},
  };
  // Reserve synchronously so repeated clicks cannot both reach the file system.
  session.current=handle;
  async function execute() {
    const tools=await session.tools();
    signal.throwIfAborted();
    const missing=availableFormats(tools);
    for (const f of formats) if (missing[f]) throw new Error(missing[f]);
    const root=await locationFor(session,folder);
    handle.root=root;
    if (measure) {
      const stats=await benchmark(project,root,tools,signal);
      return {status:'complete',stats,files:[]};
    }
    const job=await prepareExport(project,root,{name,formats});
    return runExport(job,e=>{handle.progress=e;},signal,{poster});
  }
  handle.done=execute().catch(e=>({
    status:signal.aborted ? 'cancelled' : 'failed',files:[],error:signal.aborted ? '작업을 취소했습니다.' : failureHint(e),
  })).then(result=>{
    handle.busy=false;
    handle.result={...result,id:handle.id,root:handle.root};
    return handle.result;
  });
  return handle;
}

async function payload(req) {
  let length=0;
  const parts=[];
  for await (const chunk of req) {
    length+=chunk.length;
    if (length>5*1024*1024) throw new Error('설정 파일이 너무 큽니다.');
    parts.push(chunk);
  }
  return JSON.parse(Buffer.concat(parts).toString('utf8'));
}

export async function serveExport(session,req,res) {
  const json=(status,value)=>{
    res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});
    res.end(JSON.stringify(value));
  };
  if (req.method!=='POST' || req.headers.origin!=='http://'+req.headers.host ||
      req.headers['x-studio-token']!==session.token || req.headers['content-type']!=='application/json') {
    return json(403,{error:'이 편집기에서만 내보낼 수 있습니다.'});
  }
  try {
    const body=await payload(req);
    if (req.url==='/api/vision' || req.url==='/api/reconstruct') {
      if(session.analyzing) return json(409,{error:'사진 분석이 진행 중입니다.'});
      session.analyzing=true;
      try {
        const result=req.url==='/api/vision'?await analyzeView(body.rgb):await reconstruct(body.rgb,()=>res.destroyed);
        if(!res.destroyed) return json(200,result);
        return;
      }
      catch { if(!res.destroyed) return json(422,{error:'로컬 모델을 사용할 수 없습니다.'});return; }
      finally { session.analyzing=false; }
    }
    if (req.url==='/api/read-text') return json(200,await readText(body.jpeg));
    if (req.url.startsWith('/api/batch/')) {
      return await serveBatch(session,req.url.slice('/api/batch/'.length),body,res,json,availableFormats);
    }
    if (req.url==='/api/info') return json(200,{root:session.root,missing:availableFormats(await session.tools())});
    if (req.url==='/api/export' || req.url==='/api/measure') {
      const handle=submitExport(session,body.project,body.requested,req.url==='/api/measure');
      return json(200,{id:handle.id,measure:handle.measure});
    }
    const current=session.current;
    if (!current || current.id!==body.id) return json(404,{error:'이 세션에서 작업을 찾을 수 없습니다.'});
    if (req.url==='/api/cancel') current.cancel();
    if (req.url==='/api/status' || req.url==='/api/cancel') {
      return json(200,{busy:current.busy,progress:current.progress,result:current.result});
    }
    if (req.url==='/api/file' && current.result?.status==='complete') {
      const item=current.result.files.find(f=>f.format===body.format);
      if (!item) throw new Error('파일을 찾을 수 없습니다.');
      const path=join(current.root,item.path);
      if (await realpath(path)!==path) throw new Error('파일 경로가 변경되었습니다.');
      const bytes=await readFile(path);
      if (createHash('sha256').update(bytes).digest('hex')!==item.sha256) throw new Error('파일이 변경되었습니다.');
      res.writeHead(200,{'Content-Type':'application/octet-stream'});
      return res.end(bytes);
    }
    json(404,{error:'알 수 없는 작업입니다.'});
  } catch (e) { json(e.code==='CONFLICT'?409:400,{error:failureHint(e)}); }
}
