import { normalize,jobKey,planKey,version } from './identity.mjs';

export function expandBatch(rows,mode='rows') {
  if (!['rows','all'].includes(mode)) throw Error('행별 지정 또는 모든 조합을 선택하세요.');
  const jobs=new Map();
  const colors=[...new Set(rows.map(r=>r.project.product.options.color.toLowerCase()))];
  const aspects=[...new Set(rows.map(r=>r.project.output.aspect))];
  let total=0;
  // Keep each product, copy and seed together even in Cartesian mode.
  for (const {line,project,name} of rows) {
    const p=normalize(project);
    for (const color of mode==='all'?colors:[p.product.options.color]) {
      for (const aspect of mode==='all'?aspects:[p.output.aspect]) {
        if (++total>20000 || jobs.size>=500) throw Error('조합 수가 많습니다. 표를 나눠서 확인하세요.');
        p.product.options.color=color;
        p.output.aspect=aspect;
        const id=jobKey(p);
        if (jobs.has(id)) {
          const lines=jobs.get(id).lines;
          if (!lines.includes(line)) lines.push(line);
          continue;
        }
        const suffix='-'+aspect.replace(':','x')+'-'+id.slice(0,10);
        const label=name && mode==='rows'?name:(name||p.product.id)+suffix;
        jobs.set(id,{id,name:label,lines:[line],project:structuredClone(p),
          status:'pending',files:[],attempt:0,history:[]});
      }
    }
  }
  const list=[...jobs.values()];
  return {id:planKey(list),version,jobs:list,state:'ready',duplicates:total-list.length};
}
