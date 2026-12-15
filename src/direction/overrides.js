import { arc, sampleCamera, validateKeys } from './camera.js';

export const keyLimits = { yaw:[-360,360], el:[0,85], fov:[15,70], focusOffset:[-3,3], panX:[-.35,.35], panY:[-.35,.35], zoom:[.7,2.5] };
const fields=Object.keys(keyLimits);

export function overrideIssues(overrides, reference) {
  const path='direction.overrides';
  if (!Array.isArray(overrides) || (reference && overrides.length)) {
    return [{ path,reason:'카메라 편집 목록 오류',hint:'일반 광고에만 카메라 키 목록을 사용할 수 있습니다.' }];
  }
  const taken=new Set(), issues=[];
  for (const [index,k] of overrides.entries()) {
    const valid=k && typeof k.cutId==='string' && /^[a-z][a-z0-9-]{0,31}$/.test(k.cutId)
      && Number.isSafeInteger(k.frame) && k.frame>=0 && fields.some(f=>Object.hasOwn(k,f))
      && Object.keys(k).every(f=>['cutId','frame'].includes(f) || (f==='easing' && ['smooth','linear','in','out'].includes(k[f]))
        || (fields.includes(f)
        && Number.isFinite(k[f]) && k[f]>=keyLimits[f][0] && k[f]<=keyLimits[f][1]));
    const key=valid ? k.cutId + '/' + k.frame : null;
    if (!valid || taken.has(key)) issues.push({
      path:path+'['+index+']', reason:'카메라 키 형식 또는 중복 오류',
      hint:'컷 ID, 컷 기준 프레임 번호와 편집 범위를 확인하세요.',
    });
    taken.add(key);
  }
  return issues;
}

// Key offsets are local to stable cut IDs. Keep out-of-range edits in the
// project so a later duration or rate change can bring them back.
export function applyKeys(cuts, overrides, issues) {
  for (const [i,edit] of overrides.entries()) {
    const cut=cuts.find(c=>c.id===edit.cutId);
    const warn = message => issues.push({ path:'direction.overrides['+i+']',
      reason:edit.cutId+' 컷 '+edit.frame+'번 키 · '+message, hint:'키는 보존했습니다. 원래 규격으로 돌아가거나 잠금을 해제하세요.' });
    if (!cut || edit.frame>=cut.endFrame-cut.startFrame) {
      warn('현재 시간표를 벗어나 적용할 수 없습니다.');
      continue;
    }
    const frame=cut.startFrame+edit.frame;
    const values=sampleCamera(cut.automatic,frame,cut);
    const key={...values,easing:edit.easing ?? 'smooth'};
    for (const field of fields) if (Object.hasOwn(edit,field)) key[field]=edit[field];
    if (cut.detail && (Math.abs(arc(cut.target.yaw,key.yaw))>32 || Math.abs(cut.target.el-key.el)>20)) {
      warn('접사 방향이 제품의 보이는 면을 벗어납니다.');
      continue;
    }
    const keys=[...cut.keys.filter(k=>k.frame!==frame),key].sort((a,b)=>a.frame-b.frame);
    validateKeys(keys,cut);
    cut.keys=keys;
    cut.locked=true;
  }
}
