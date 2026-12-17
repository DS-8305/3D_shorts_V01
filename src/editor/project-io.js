import { decodeProject,encodeProject } from '../project/codec.js';

export const openProject=decodeProject;

export function bindFiles({read,load,errors}) {
  const file=document.getElementById('file');
  document.getElementById('open').onclick=()=>file.click();
  file.onchange=async()=>{
    const selected=file.files[0];
    if (!selected) return;
    file.value='';
    let text;
    try { text=await selected.text(); }
    catch {
      return errors([{path:'JSON',reason:'파일을 읽을 수 없습니다.',hint:'다른 파일을 선택하세요.'}]);
    }
    const parsed=openProject(text);
    if (Array.isArray(parsed)) return errors(parsed);
    load(parsed);
  };
  document.getElementById('save').onclick=()=>{
    const project=read();
    const data=new Blob([encodeProject(project)],{type:'application/json'});
    const link=document.createElement('a');
    link.href=URL.createObjectURL(data);
    link.download=project.story?.relief?'photo-3d-project.json':project.direction.duration==='v2' ? 'mac-reference.json' : project.product.id+'-project.json';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),15000);
  };
}
