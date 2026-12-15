import { atomic } from './checkpoint.mjs';
import { counts,reason } from './states.mjs';

export function summarizeBatch(q) {
  return {
    id:q.id,version:q.version,state:q.state,counts:counts(q),
    jobs:q.jobs.map(({id,lines,project,name,status,attempt,history,files})=>({
      id,lines,project:structuredClone(project),seed:project.seed,name,status,attempt,
      elapsedMs:history.reduce((n,h)=>n+h.elapsedMs,0),
      history:history.map(h=>({...h,error:h.error?reason({message:h.error}):''})),
      files:structuredClone(files),
    })),
  };
}

const escape=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const labels={pending:'대기',running:'진행',complete:'성공',failed:'실패',cancelled:'취소'};
export async function writeReport(folder,queue) {
  const report=summarizeBatch(queue);
  const rows=report.jobs.map(j=>{
    const links=j.files.map(f=>{
      const url=f.path.split('/').map(encodeURIComponent).join('/');
      const label=f.format==='png'?'<img alt="포스터" src="'+url+'">':escape(f.format.toUpperCase());
      return '<a href="'+url+'">'+label+'</a>';
    });
    return '<article><small>'+j.lines.join(', ')+'행 · '+escape(j.project.product.id)+' · '+labels[j.status]+
      ' · '+(j.elapsedMs/1000).toFixed(1)+'초</small><h2>'+escape(j.project.brand.productName)+'</h2><p>'+
      escape(j.project.brand.tagline)+'</p>'+links.join(' · ')+'</article>';
  });
  const html='<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
    '<title>3D Shorts · 제작 결과</title><style>body{margin:5%;background:#17191c;color:white;font:16px system-ui}'+
    'main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr));gap:18px}article{border-radius:14px;padding:20px;'+
    'background:#24272b;overflow-wrap:anywhere}img{display:block;margin-top:12px;width:100%;max-height:420px;object-fit:contain}'+
    'a{color:#9de5c2}small{color:#bdc4cb}h2{margin-bottom:4px}</style><h1>3D Shorts · 제작 결과</h1><p>'+
    Object.entries(report.counts).map(([k,n])=>labels[k]+' '+n).join(' · ')+
    '　<a href="results.json" download>재현 기록 JSON</a></p><main>'+rows.join('')+'</main></html>';
  await atomic(folder,'results.json',JSON.stringify(report,null,2)+'\n');
  await atomic(folder,'index.html',html);
  return report;
}
