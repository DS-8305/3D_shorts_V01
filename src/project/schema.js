import { validSolid } from '../brand/solid.js';
import { finishes,validRange } from '../brand/view.js';
import { surfaces, validPhoto } from '../brand/photo.js';
import { overrideIssues } from '../direction/overrides.js';
import { styles, backgrounds } from '../direction/looks.js';
import { profileIssues } from './profile.js';
import { isUint32 } from './seed.js';
import { catalog, optionIssues } from '../products/catalog.js';

const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const text = value => typeof value === 'string' && value.trim().length > 0;
const color = value => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
const gain = value => Number.isFinite(value) && value >= 0 && value <= 1;

export function parseProject(raw) {
  const issues = [];
  const issue = (path, reason, hint) => issues.push({ path, reason, hint });
  function fields(path, value, allowed) {
    if (!object(value)) {
      issue(path || '$', '설정 객체가 필요합니다.', '예제의 항목 구조를 확인하세요.');
      return false;
    }
    for (const key of Object.keys(value)) {
      if (!allowed.includes(key)) {
        issue(path ? path + '.' + key : key, '알 수 없는 항목입니다.', '이름을 확인하거나 항목을 제거하세요.');
      }
    }
    return true;
  }
  function requireValue(path, valid, hint) {
    if (!valid) issue(path, '값이 없거나 형식이 잘못됐습니다.', hint);
  }

  if (!fields('', raw, ['schemaVersion', 'product', 'brand', 'direction', 'audio', 'output', 'seed', 'photo', 'story'])) return issues;
  const { schemaVersion, product, brand, direction, audio, output, seed } = raw;
  requireValue('schemaVersion', schemaVersion === 1, '버전 1의 설정을 사용하세요.');
  requireValue('seed', isUint32(seed), '0~4294967295 사이의 정수를 입력하세요.');
  if (fields('product', product, ['id', 'options'])) {
    const allowed = direction?.duration === 'v2' ? ['macbook'] : Object.keys(catalog);
    requireValue('product.id', allowed.includes(product.id), allowed.join(', ') + ' 중 하나를 선택하세요.');
    if (typeof product.id==='string' && Object.hasOwn(catalog,product.id)) {
      if (object(product.options)) issues.push(...optionIssues(product.id,product.options));
      else issue('product.options','상품 옵션이 없습니다.','상품별 치수와 색상을 확인하세요.');
    }
  }
  if (Object.hasOwn(raw,'photo') && fields('photo',raw.photo,['mode','src'])) {
    const {src,mode}=raw.photo;
    requireValue('photo.src',validPhoto(src),'편집기에서 선택 영역을 다시 저장하세요.');
    requireValue('photo.mode',direction?.duration!=='v2' && (mode==='ending' ||
      (mode==='surface' && product?.options?.container!=='tint' && Object.hasOwn(surfaces,product?.id))),'일반 광고에서 지원하는 사진 위치를 선택하세요.');
  }
  if (Object.hasOwn(raw,'story') && fields('story',raw.story,['items','photosOnly','relief'])) {
    const {items,photosOnly,relief}=raw.story;
    if(Object.hasOwn(raw.story,'relief') && fields('story.relief',relief,['depth','amount','finish','solid'])) {
      requireValue('story.relief',photosOnly===true && items?.length===1,'사진 한 장을 선택하세요.');
      requireValue('story.relief.amount',Number.isInteger(relief.amount) && relief.amount>=0 && relief.amount<=100,'입체감은 0~100 사이의 정수입니다.');
      requireValue('story.relief.finish',finishes.includes(relief.finish),'표면 재질을 확인하세요.');
      if(Object.hasOwn(relief,'solid')) requireValue('story.relief.solid',validSolid(relief.solid),'360° 모델을 다시 만드세요.');
      if(Object.hasOwn(relief,'depth')) requireValue('story.relief.depth',validRange(relief.depth),'사진을 다시 분석하세요.');
    }
    requireValue('story',!Object.hasOwn(raw,'photo') && direction?.duration!=='v2' &&
      typeof photosOnly==='boolean','일반 광고에서 사진 구성을 한 가지만 선택하세요.');
    if (!Array.isArray(items) || items.length<1 || items.length>6) {
      issue('story.items','사진 개수를 확인하세요.','사진 1~6장을 사용하세요.');
    } else {
      for(const [i,item] of items.entries()) {
        const key='story.items.'+i;
        if (!fields(key,item,['src','caption'])) continue;
        requireValue(key+'.src',validPhoto(item.src,!!relief),'상품 사진을 다시 선택하세요.');
        requireValue(key+'.caption',typeof item.caption==='string' && item.caption.length<=36 &&
          !/[\r\n]/.test(item.caption),'장면별 문구는 한 줄 36자 이내로 입력하세요.');
      }
    }
  }
  const labels = ['name', 'productName', 'tagline', 'wordmark'];
  if (fields('brand', brand, [...labels, 'color'])) {
    for (const key of labels) requireValue('brand.' + key, text(brand[key]), '표시할 문구를 입력하세요.');
    requireValue('brand.color', color(brand.color), '#RRGGBB 형식으로 입력하세요.');
  }
  if (fields('direction', direction, ['duration', 'style', 'background', 'overrides'])) {
    requireValue('direction.style', Object.keys(styles).includes(direction.style),
      'minimal, luxury, future 중 하나를 선택하세요.');
    requireValue('direction.background', Object.keys(backgrounds).includes(direction.background),
      'black, white, gradient 중 하나를 선택하세요.');
    issues.push(...overrideIssues(direction.overrides,direction.duration==='v2'));
  }
  if (fields('audio', audio, ['track', 'musicGain', 'fxGain', 'muted'])) {
    requireValue('audio.track', ['pulse', 'ambient', 'none'].includes(audio.track), 'pulse, ambient, none 중 하나를 선택하세요.');
    for (const key of ['musicGain', 'fxGain']) {
      requireValue('audio.' + key, gain(audio[key]), '0~1 사이의 음량을 입력하세요.');
    }
    requireValue('audio.muted', typeof audio.muted === 'boolean', 'true 또는 false를 입력하세요.');
  }
  if (fields('output', output, ['aspect', 'size', 'fps', 'formats'])) {
    const formats = output.formats;
    requireValue('output.formats', Array.isArray(formats) && formats.length > 0, '한 가지 이상의 출력 형식을 선택하세요.');
    if (Array.isArray(formats)) {
      for (const [i, format] of formats.entries()) {
        requireValue('output.formats[' + i + ']', ['html', 'mp4', 'png'].includes(format) && formats.indexOf(format) === i,
          'html, mp4, png 중 중복 없이 선택하세요.');
      }
    }
  }
  issues.push(...profileIssues(output, direction?.duration));
  return issues.length ? issues : structuredClone(raw);
}
