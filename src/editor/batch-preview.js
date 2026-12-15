import { catalog } from '../products/catalog.js';
import { aspects } from '../project/profile.js';

const el=id=>document.getElementById(id);
export function element(tag,text='',css='') {
  const node=document.createElement(tag);
  node.textContent=text;
  if (css) node.className=css;
  return node;
}

function field(key,title,value,placeholder,choices) {
  const label=element('label',title,'cell-'+key);
  const input=element(choices?'select':key==='tagline'?'textarea':'input');
  input.dataset.key=key;
  if (choices) {
    input.add(new Option(placeholder,''));
    if (value && !Object.hasOwn(choices,value)) input.add(new Option('확인 · '+value,value));
    for (const [v,name] of Object.entries(choices)) input.add(new Option(name,v));
  } else {
    if (key==='tagline') input.rows=1;
    else input.type='text';
    input.placeholder=placeholder;
    input.autocomplete='off';
  }
  input.value=value??'';
  label.append(input);
  return label;
}
export function addEntry({line,values:v},base,remove) {
  const row=element('div','','batchRow');
  row.dataset.line=line;
  const del=element('button','×');
  del.setAttribute('aria-label',line+'행 삭제');
  del.onclick=()=>{row.remove();remove();};
  const select=field('product','상품',v.product,catalog[base.product.id].name,
    Object.fromEntries(Object.entries(catalog).map(([key,c])=>[key,c.name])));
  const color=field('color','제품 색상',v.color,'#RRGGBB');
  const tint=element('input');
  tint.type='color';
  tint.setAttribute('aria-label',line+'행 색상 선택');
  color.append(tint);
  const text=color.querySelector('input');
  const adjust=()=>{
    const product=select.querySelector('select').value;
    const fallback=!product || product===base.product.id ? base.product.options.color :
      Object.hasOwn(catalog,product)?catalog[product].options.find(o=>o.key==='color').value:'#808080';
    tint.value=/^#[0-9a-f]{6}$/i.test(text.value)?text.value:fallback;
    text.placeholder=fallback;
  };
  select.onchange=text.oninput=adjust;
  tint.oninput=()=>{text.value=tint.value;};
  adjust();
  row.append(element('b',String(line)),select,color,
    field('productName','제품명',v.productName,base.brand.productName),field('tagline','광고 문구',v.tagline,base.brand.tagline),
    field('aspect','화면비',v.aspect,base.output.aspect,Object.fromEntries(aspects.map(a=>[a,a]))),del,
    field('seed','시드',v.seed,base.seed),field('name','파일명',v.name,'자동 지정'));
  el('batchRows').append(row);
}

export const readEntries=()=>[...el('batchRows').children].map(row=>({
  line:Number(row.dataset.line),
  values:Object.fromEntries([...row.querySelectorAll('[data-key]')].map(input=>[input.dataset.key,input.value])),
}));

const space=n=>n>=1024**3?(n/1024**3).toFixed(1)+' GiB':Math.ceil(n/1024**2)+' MiB';
export function showPreview(v) {
  const region=el('batchPreview');
  region.replaceChildren();
  region.hidden=false;
  const metrics=element('div','','batchMetrics');
  for (const [title,value] of [['제작할 광고',v.ads+'건'],['출력 파일',v.files+'개'],['필요 공간 예상',space(v.bytes)],
    ['예상 시간',v.seconds>60?Math.ceil(v.seconds/60)+'분':v.seconds+'초']]) {
    const cell=element('div',title);
    cell.append(element('strong',value));
    metrics.append(cell);
  }
  region.append(metrics);
  const details=element('details');
  details.append(element('summary','파일명 확인 · '+Object.entries(v.counts).filter(([,n])=>n).map(([f,n])=>f.toUpperCase()+' '+n).join(' / ')+
    ' · 중복 '+v.duplicates+'건 통합'));
  for (const item of v.items) details.append(element('p',item.lines.join(', ')+'행　'+item.names.join('　')));
  region.append(details,element('p','남은 공간 '+space(v.freeBytes)+' · 시간은 FHD 표본 기준 추정치입니다. PC와 장면에 따라 달라집니다.','note'));
  for (const issue of v.issues) {
    region.append(element('p',issue.lines.join(', ')+'행 · '+issue.message,'batchWarning'));
    for (const line of issue.lines) el('batchRows').querySelector('[data-line="'+line+'"]')?.classList.add('invalid');
  }
}
