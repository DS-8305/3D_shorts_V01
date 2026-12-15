import { readFile,writeFile } from 'node:fs/promises';
import { catalog } from '../src/products/catalog.js';
import { compileFilm } from '../src/direction/compile.js';
import { soundEvents } from '../src/audio/events.js';
import { hashFile } from '../src/export/job.mjs';
import { qa,save,json } from '../test/matrix/render.mjs';
import { template } from '../test/matrix/coverage.mjs';

export const criteria=[
  ['형상','부품끼리 겹치거나 떠 있지 않고 윤곽이 자연스러운가요?'],
  ['재질과 빛','표면의 재질이 구별되고 빛과 그림자가 움직임을 따라가나요?'],
  ['움직임','속도 변화와 장면 전환이 자연스러운가요?'],
  ['구도와 카피','화면 안에서 제품 전체와 한글 문구를 읽을 수 있나요?'],
  ['음향','소리가 장면과 맞고 이동한 뒤에도 겹침이나 끊김이 없나요?'],
];
export function makeReviewSheet(movies,questions=criteria) {
  const items=[],products=[];
  for (const [id,{name}] of Object.entries(catalog)) {
    const m=movies.find(r=>r.id===id);
    if (!m?.ok) throw Error(id+' 영상 검사 기록이 필요합니다.');
    const f=compileFilm(template(id));
    const action=f.cuts.find(c=>c.id==='action')??f.cuts[1];
    const event=soundEvents(f).find(e=>e.frame>0 && e.type!=='cut');
    const frames=[f.heroFrame,Math.floor(f.cuts[0].endFrame/2),Math.floor((action.startFrame+action.endFrame)/2),m.frames-1,event.frame];
    products.push({id,name,file:m.file,fps:m.fps,frames:m.frames,sha256:m.sha256});
    questions.forEach(([criterion,question],i)=>items.push({id,criterion,question,frame:frames[i],reviewer:null,verdict:'미확인'}));
  }
  const reference=[{frame:607,seconds:5.06,name:'키보드 반사',scene:'unfold'},{frame:1950,seconds:16.25,name:'제품 제목',scene:'hero'}]
    .map(r=>({...r,verdict:'미확인',reviewer:null}));
  return {products,items,reference};
}

if (import.meta.main) {
  const sheet=makeReviewSheet((await json('evidence/products/ten/report.json')).movies);
  for (const p of sheet.products) {
    if (await hashFile('evidence/products/ten/'+p.file)!==p.sha256) throw Error(p.id+' 파일이 변경되었습니다.');
  }
  const layout=await readFile('tools/review-template.html','utf8');
  await writeFile(qa+'/review.html',layout.replace('/*DATA*/',()=>JSON.stringify(sheet).replaceAll('<','\\u003c')));
  await save(qa+'/visual-review.json',sheet);
  console.log(sheet.products.length,'products',sheet.items.length,'human judgements pending');
}
