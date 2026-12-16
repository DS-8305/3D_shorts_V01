import { describeOptions } from './options.js';

export const tintCopy={name:'ROSA STUDIO',productName:'로즈 글로우',wordmark:'LIP TINT',tagline:'투명한 빛에 담은 로즈',color:'#f8dce4'};
const examples={
  sneaker:['모루','플로우 러너','FLOW','한 걸음 더 가볍게'],
  car:['루멘','아크 GT','ARC','길 위에 그리는 빛'],
  smartwatch:['리프','리프 액티브','LIFT','손목 위 작은 변화'],
  earbuds:['이음','이음 미니','IEUM','귀를 채우는 한 곡'],
  watch:['윤슬','윤슬 클래식','YUNSEUL','시선이 머무는 시간'],
  macbook:['노트 스튜디오','하루를 여는 노트북','NOTE','작업에 집중할 시간'],
  cosmetic:['온결','데일리 크림','ONGYEOL','매일 피부에 닿는 부드러움'],
  can:['산들','제주 감귤 소다','SANDLE','시원하게 즐기는 감귤 한 잔'],
  phone:['미로','미로 라이트','MIRO','첫 화면부터 나답게'],
  perfume:['이슬','새벽 정원','DAWN','한 방울로 시작하는 아침'],
};
const el=id=>document.getElementById(id);

export function bindForm(read,edit,finish) {
  const inputs=new Map();
  let shown;
  function bind(path,id,get,set) {
    const input=el(id);
    const error=document.createElement('small');
    error.id=id+'Error';
    error.hidden=true;
    input.after(error);
    input.setAttribute('aria-describedby',error.id);
    inputs.set(path,{input,error,get});
    input.oninput=()=>{
      set(read(),input);
      edit(id);
    };
    input.onchange=finish;
    input.onblur=finish;
  }
  for (const key of Object.keys(read().brand)) {
    bind('brand.'+key,key,p=>p.brand[key],(p,i)=>p.brand[key]=i.value);
  }
  bind('product.options.color','finish',p=>p.product.options.color,(p,i)=>p.product.options.color=i.value);
  function options(id) {
    const variant=id+'-'+(read().product.options.container??'');
    if (shown===variant) return;
    shown=variant;
    const pane=el('dimensions');
    pane.replaceChildren();
    for (const key of inputs.keys()) {
      if (key.startsWith('product.') && key!=='product.options.color') inputs.delete(key);
    }
    const specs=describeOptions(id,read().product.options);
    for (const o of specs) {
      if (o.key==='color' || o.key==='container' || o.linked) continue;
      const label=document.createElement('label');
      label.textContent=o.label+(o.unit?' ('+o.unit+')':'');
      const select=o.type==='select';
      const input=document.createElement(select?'select':'input');
      input.id=o.key==='finish'?'surfaceFinish':o.key;
      if (select) {
        for (const [value,caption] of Object.entries(o.choices)) input.add(new Option(caption,value));
      } else if (o.type==='color') {
        input.type='color';
      } else if (o.type==='time') {
        input.type='time';
        input.step='1';
      } else {
        Object.assign(input,{type:'number',min:o.min,max:o.max,step:'any',title:o.min+'~'+o.max+' '+o.unit});
      }
      label.append(input);
      pane.append(label);
      bind('product.options.'+o.key,input.id,p=>p.product.options[o.key]??o.value,(p,i)=>{
        let value=o.type==='number'?i.valueAsNumber:i.value;
        if (o.type==='time' && value.length===5) value+=':00';
        p.product.options[o.key]=value;
        for (const spec of specs) if (spec.linked===o.key) p.product.options[spec.key]=value;
      });
    }
    pane.classList.toggle('thirds',pane.childElementCount===3);
  }
  el('example').onclick=()=>{
    const project=read();
    const [name,productName,wordmark,tagline]=examples[project.product.id];
    Object.assign(project.brand,project.product.options.container==='tint'?tintCopy:{name,productName,wordmark,tagline});
    fill();
    edit();
  };
  function fill() {
    const project=read();
    options(project.product.id);
    for (const {input,get} of inputs.values()) input.value=get(project);
  }
  function validate(issues) {
    const current=read().product;
    if (current.id==='watch') el('bandColor').parentElement.hidden=current.options.band!=='leather';
    for (const [path,{input,error}] of inputs) {
      const issue=issues.find(i=>i.path===path);
      input.setAttribute('aria-invalid',String(Boolean(issue)));
      error.hidden=!issue;
      error.textContent=issue?.hint || '';
    }
  }
  return {fill,validate};
}
