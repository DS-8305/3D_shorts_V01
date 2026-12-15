import { readFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { decodeProject } from '../src/project/codec.js';
import { prepareExport } from '../src/export/job.mjs';
import { runExport } from '../src/export/run.mjs';

const usage='npm run export -- "설정.json" "저장 폴더" [--formats html,mp4,png] [--name 이름] [--frame 0] [--title auto|on|off] [--guides]';

export async function exportFiles(args) {
  const {values,positionals}=parseArgs({args,allowPositionals:true,options:{
    formats:{type:'string'},name:{type:'string'},frame:{type:'string'},title:{type:'string'},
    guides:{type:'boolean'},help:{type:'boolean'},
  }});
  if (values.help) { console.log(usage); return; }
  if (positionals.length!==2) throw new Error(usage);
  const [path,folder]=positionals;
  const project=decodeProject((await readFile(path,'utf8')).replace(/^\uFEFF/,''));
  if (Array.isArray(project)) throw new TypeError(project.map(i=>i.path+' '+i.reason+' '+i.hint).join('\n'));
  const formats=values.formats?.split(',') ?? project.output.formats;
  if (values.frame!==undefined && !/^\d+$/.test(values.frame)) throw new TypeError('0부터 시작하는 정수 프레임을 입력하세요.');
  const frame=values.frame===undefined ? undefined : Number(values.frame);
  if (values.title!==undefined && !['auto','on','off'].includes(values.title)) throw new TypeError('제목은 auto, on, off 중 하나를 선택하세요.');
  if ((values.guides || values.title || frame!==undefined) && !formats.includes('png')) {
    throw new Error('프레임, 제목, 안전선 설정은 PNG 포스터에만 사용합니다.');
  }
  const job=await prepareExport(project,folder,{formats,name:values.name});
  const controller=new AbortController();
  const interrupt=()=>controller.abort();
  process.once('SIGINT',interrupt);
  let phase;
  try {
    const result=await runExport(job,step=>{
      if (step.phase!==phase) console.error(step.phase,step.percent+'%');
      phase=step.phase;
    },controller.signal,{poster:{frame,title:values.title,guides:values.guides}});
    if (result.status!=='complete') throw new Error(result.error);
    return {folder:job.root,files:result.files};
  } finally { process.off('SIGINT',interrupt); }
}

if (import.meta.main) {
  try {
    const result=await exportFiles(process.argv.slice(2));
    if (result) console.log(JSON.stringify(result,null,2));
  } catch (error) {
    console.error(error.message);
    process.exitCode=1;
  }
}
