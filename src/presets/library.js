import { parseProject } from '../project/schema.js';
import { catalog } from '../products/catalog.js';

function checked(input) {
  const result=parseProject(input);
  if (Array.isArray(result)) throw Error(result.map(i=>i.path+' '+i.hint).join(' '));
  return result;
}
export function savePreset(project,scope='brand') {
  const {product,brand,direction}=checked(project);
  if (!['brand','direction'].includes(scope)) throw Error('저장 범위를 확인하세요.');
  const preset={kind:'3d-shorts-preset',version:1,source:product.id,scope,brand};
  if (scope==='direction') {
    if (direction.duration==='v2') throw Error('연출은 일반 광고에서 저장할 수 있습니다.');
    preset.direction=direction;
  }
  return preset;
}
export function applyPreset(project,preset) {
  if (preset?.version!==1 || preset.kind!=='3d-shorts-preset') throw Error('내 설정 파일의 형식과 버전 1을 확인하세요.');
  if (!['brand','direction'].includes(preset.scope) || !Object.hasOwn(catalog,preset.source)) {
    throw Error('저장한 상품과 적용 범위를 확인하세요.');
  }
  const next=checked(project);
  next.brand=structuredClone(preset.brand);
  if (preset.scope==='direction') {
    if (!preset.direction || preset.direction.duration==='v2' || next.direction.duration==='v2') {
      throw Error('일반 광고에서 저장한 연출을 일반 광고에 적용하세요.');
    }
    next.direction=structuredClone(preset.direction);
    if (next.product.id!==preset.source) next.direction.overrides=[];
  }
  return checked(next);
}
