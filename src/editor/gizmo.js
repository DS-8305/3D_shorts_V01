import { Raycaster } from 'three';
import { keyLimits } from '../direction/overrides.js';
import { guideRect } from './guides.js';
import { pause,withPreview,previewCamera } from './transport.js';

const el=id=>document.getElementById(id);
const bound=(field,n)=>Number(Math.max(keyLimits[field][0],Math.min(keyLimits[field][1],n)).toFixed(3));

export function bindGizmo({snapshot,edit,commit}) {
  const canvas=el('live'),panel=el('keyEditor');
  let tool='rotate',drag;
  const buttons=el('tools').querySelectorAll('[data-tool]');
  for (const b of buttons) b.onclick=()=>{
    tool=b.dataset.tool;
    for (const other of buttons) other.setAttribute('aria-pressed',String(b===other));
    el('toolHint').textContent={
      rotate:'좌우·상하로 드래그하여 각도를 저장하세요.',
      pan:'드래그하여 화면 속 상품의 위치를 바꾸세요.',
      zoom:'위로 드래그하면 확대됩니다.',
      focus:'초점을 맞출 제품 표면을 클릭하세요. 보정 한도는 ±3cm입니다.',
    }[tool];
    canvas.dataset.tool=tool;
  };
  panel.ontoggle=()=>{
    canvas.classList.toggle('editing',panel.open && !el('timeline').hidden);
    if (panel.open) pause();
  };
  function pickFocus(e,values) {
    const rect=canvas.getBoundingClientRect();
    let offset;
    withPreview(({product,camera,profile})=>{
      const box=guideRect(profile,rect.width,rect.height);
      const x=(e.clientX-rect.left-box.left)/box.width*2-1;
      const y=1-(e.clientY-rect.top-box.top)/box.height*2;
      if (Math.max(Math.abs(x),Math.abs(y))>1) return;
      const ray=new Raycaster();
      ray.setFromCamera({x,y},camera);
      const hit=ray.intersectObject(product.root,true).find(h=>h.object.visible && h.object.material?.visible!==false);
      if (hit) offset=-hit.point.applyMatrix4(camera.matrixWorldInverse).z-values.dist;
    });
    if (offset===undefined) {
      el('keyError').textContent='초점을 맞출 상품 표면을 클릭하세요.';
      el('keyError').hidden=false;
      return;
    }
    commit(edit({...values.key,focusOffset:bound('focusOffset',offset)}));
  }
  canvas.onpointerdown=e=>{
    if (e.button!==0 || !e.isPrimary || !panel.open || el('timeline').hidden || el('save').disabled || el('openBoard').disabled) return;
    pause();
    const values=snapshot();
    if (tool==='focus') return pickFocus(e,values);
    drag={x:e.clientX,y:e.clientY,...values,id:e.pointerId};
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if (e.pointerId!==drag?.id) return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    const key={...drag.key};
    if (tool==='rotate') {
      key.yaw=Math.max(+el('yaw').min,Math.min(+el('yaw').max,bound('yaw',key.yaw+dx*.3)));
      key.el=Math.min(+el('el').max,bound('el',key.el-dy*.2));
    } else if (tool==='pan') {
      const box=guideRect(drag.profile,canvas.clientWidth,canvas.clientHeight);
      key.panX=bound('panX',key.panX+dx/box.width);
      key.panY=bound('panY',key.panY+dy/box.height);
    } else key.zoom=bound('zoom',key.zoom*Math.exp(-dy/200));
    drag.next=edit(key);
    if (!Array.isArray(drag.next)) {
      previewCamera(drag.next);
      for (const field of Object.keys(keyLimits)) el(field).value=key[field];
    }
  };
  canvas.onpointerup=e=>{
    if (e.pointerId!==drag?.id) return;
    const next=drag.next;
    drag=null;
    if (next) commit(next);
  };
  canvas.onlostpointercapture=()=>{
    if (!drag) return;
    for (const field of Object.keys(keyLimits)) el(field).value=drag.key[field];
    drag=null;
    previewCamera();
  };
}
