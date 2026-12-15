const examples={
  macbook:['노트 스튜디오','하루를 여는 노트북','NOTE','작업에 집중할 시간'],
  cosmetic:['온결','데일리 크림','ONGYEOL','매일 피부에 닿는 부드러움'],
  can:['산들','제주 감귤 소다','SANDLE','시원하게 즐기는 감귤 한 잔'],
};
const dimensions=['widthMm','depthMm','heightMm'];
const el=id=>document.getElementById(id);

export function bindForm(read,edit,finish) {
  const inputs=new Map();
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
  for (const key of dimensions) {
    bind('product.options.'+key,key,p=>p.product.options[key],(p,i)=>p.product.options[key]=i.valueAsNumber);
  }
  bind('product.options.color','finish',p=>p.product.options.color,(p,i)=>p.product.options.color=i.value);
  el('example').onclick=()=>{
    const project=read();
    const [name,productName,wordmark,tagline]=examples[project.product.id];
    Object.assign(project.brand,{name,productName,wordmark,tagline});
    fill();
    edit();
  };
  function fill() {
    const project=read();
    for (const {input,get} of inputs.values()) input.value=get(project);
  }
  function validate(issues) {
    for (const [path,{input,error}] of inputs) {
      const issue=issues.find(i=>i.path===path);
      input.setAttribute('aria-invalid',String(Boolean(issue)));
      error.hidden=!issue;
      error.textContent=issue?.hint || '';
    }
  }
  return {fill,validate};
}
