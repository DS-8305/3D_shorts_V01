import { applyPreset,savePreset } from '../presets/library.js';

const el=id=>document.getElementById(id);
export function download(blob,name) {
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download=name;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}

export function bindLibrary({read,load}) {
  const status=el('presetStatus');
  el('presetSave').onclick=()=>{
    try {
      const preset=savePreset(read(),el('presetScope').value);
      const blob=new Blob([JSON.stringify(preset,null,2)],{type:'application/json'});
      download(blob,'3D-Shorts-'+preset.scope+'.json');
      status.textContent='내 설정을 저장했습니다. 다른 상품에서도 열 수 있습니다.';
    } catch(e) {status.textContent=e.message;}
  };
  el('presetOpen').onclick=()=>el('presetFile').click();
  el('presetFile').onchange=async event=>{
    const file=event.target.files[0];
    if (!file) return;
    event.target.value='';
    try {
      const preset=JSON.parse(await file.text());
      const next=applyPreset(read(),preset);
      load(next);
      status.textContent=next.brand.name+' · '+(preset.scope==='brand'?'브랜드 적용 완료':
        preset.source===next.product.id?'브랜드와 연출 적용 완료':'브랜드와 연출 적용 완료 · 다른 상품의 카메라 키는 제외했습니다.');
    } catch(e) {status.textContent=e instanceof SyntaxError?'내 설정 JSON을 선택하세요.':e.message;}
  };
}
