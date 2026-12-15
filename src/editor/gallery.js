import entries from '../../fixtures/catalog/index.json' with {type:'json'};
import {catalog,describeOptions} from '../products/catalog.js';

export function listTemplates() {
  return entries.map(({id,example,shots,unsupported})=>({
    id,example,name:catalog[id].name,shots:[...shots],unsupported,options:describeOptions(id),
  }));
}

// An offline HTML carries the examples as strings. Only the requested one
// becomes an editable object. No template allocates a WebGL context here.
export function templateProject(id,examples) {
  const entry=entries.find(row=>row.id===id);
  if (!entry) throw new RangeError('지원하는 상품 예시를 선택하세요.');
  const project=JSON.parse(examples[entry.example]);
  if (project.product.id!==id) throw new Error('예시 상품이 일치하지 않습니다.');
  return project;
}
