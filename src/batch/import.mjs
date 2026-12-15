import { catalog } from '../products/catalog.js';
import { parseProject } from '../project/schema.js';
import { switchProduct } from '../editor/options.js';

export const columns=['product','color','productName','tagline','aspect','seed','name'];
const titles=['제품','색상','제품명','문구','비율','시드','파일명'];
const issue=(line,message)=>({line,message});

function csv(text) {
  // Count physical lines even inside a quoted cell. A final empty line is optional.
  const records=[],issues=[];
  let line=1,start=1,cells=[],cell='',quoted=false,closed=false,bad=false;
  for (let i=0;i<=text.length;i++) {
    const c=text[i]??'\n';
    if (quoted) {
      if (c==='"') {
        if (text[i+1]==='"') {cell+='"';i++;}
        else {quoted=false;closed=true;}
      } else {cell+=c;if (c==='\n') line++;}
    } else if (c===',' || c==='\n') {
      cells.push(cell.trim());
      cell='';closed=false;
      if (c==='\n') {
        if (bad) issues.push(issue(start,'따옴표 위치를 확인하세요.'));
        else if (cells.length>1 || cells[0]) records.push({line:start,cells});
        cells=[];bad=false;start=++line;
      }
    } else if (c==='"' && !cell && !closed) quoted=true;
    else if (c==='"' || (closed && c.trim())) bad=true;
    else cell+=c;
  }
  if (quoted) issues.push(issue(start,'끝 따옴표가 없습니다.'));
  const header=records.shift();
  if (!header) return {entries:[],issues:[...issues,issue(1,'첫 행에 항목 이름을 넣으세요.')]};
  const keys=header.cells.map(k=>columns[titles.indexOf(k)]??k);
  if (!keys.every(k=>columns.includes(k)) || new Set(keys).size!==keys.length) {
    return {entries:[],issues:[issue(header.line,'첫 행의 항목과 중복을 확인하세요. '+columns.join(', '))]};
  }
  const entries=[];
  for (const {line,cells} of records) {
    if (cells.length>keys.length) {issues.push(issue(line,'첫 행보다 열이 많습니다.'));continue;}
    entries.push({line,values:Object.fromEntries(keys.map((k,i)=>[k,cells[i]??'']))});
  }
  return {entries,issues};
}

export function parseBatch(text,format,base) {
  const rows=[];
  const invalid=message=>({rows:[],entries:[],issues:[issue(1,message)]});
  if (Array.isArray(parseProject(base))) return invalid('편집기의 설정 오류를 먼저 수정하세요.');
  if (base.direction.duration==='v2') return invalid('일반 광고로 전환한 다음 일괄 제작을 여세요.');
  let entries,issues=[];
  if (format==='table') entries=text;
  else {
    if (typeof text!=='string') return invalid('UTF-8 CSV 또는 JSON 파일이 필요합니다.');
    text=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
    if (format==='csv') ({entries,issues}=csv(text));
    else if (format==='json') {
      try { entries=JSON.parse(text).map((values,i)=>({line:i+1,values})); }
      catch { return invalid('JSON 배열과 따옴표를 확인하세요.'); }
    } else return invalid('CSV 또는 JSON 파일을 선택하세요.');
  }
  if (!Array.isArray(entries) || entries.length>500) return invalid('한 번에 500행까지 입력할 수 있습니다.');
  if (!entries.length && !issues.length) return invalid('제작할 상품을 한 행 이상 넣으세요.');
  const seen=new Set();
  for (const entry of entries) {
    const {line,values}=entry??{};
    if (!Number.isSafeInteger(line) || line<1 || seen.has(line)) return invalid('원본 행 번호가 잘못되었습니다.');
    seen.add(line);
    const fail=message=>issues.push(issue(line,message));
    if (!values || typeof values!=='object' || Array.isArray(values) ||
      Object.entries(values).some(([k,v])=>!columns.includes(k) ||
        (v!=null && typeof v!=='string' && !(k==='seed' && typeof v==='number')))) {
      fail('항목 이름과 값의 형식을 확인하세요. '+columns.join(', '));continue;
    }
    const v=Object.fromEntries(columns.map(k=>[k,String(values[k]??'').trim()]));
    const id=v.product||base.product.id;
    if (!Object.hasOwn(catalog,id)) {fail('제품 ID ‘'+id+'’를 상품 목록에서 선택하세요.');continue;}
    const p=switchProduct(base,id);
    if (v.color) p.product.options.color=v.color;
    if (v.productName) p.brand.productName=v.productName;
    if (v.tagline) p.brand.tagline=v.tagline;
    if (v.aspect) p.output.aspect=v.aspect;
    if (v.seed) p.seed=/^\d+$/.test(v.seed)?Number(v.seed):NaN;
    const checked=parseProject(p);
    if (Array.isArray(checked)) fail(checked.map(i=>i.path+' '+i.hint).join(' '));
    else rows.push({line,project:checked,name:v.name});
  }
  return {rows,entries,issues:issues.sort((a,b)=>a.line-b.line)};
}
