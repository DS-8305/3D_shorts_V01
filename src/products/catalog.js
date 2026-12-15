const number=(key,label,value,min,max,unit='mm',optional=false)=>({key,label,value,min,max,unit,optional,type:'number'});
const select=(key,label,value,choices)=>({key,label,value,choices,optional:true,type:'select'});
const color=value=>({key:'color',label:'제품 색상',type:'color',value});
function round(d,h,tint,min,max,low,high) {
  return [number('widthMm','지름',d,min,max),{...number('depthMm','깊이',d,min,max),linked:'widthMm'},
    number('heightMm','높이',h,low,high),color(tint)];
}
export const catalog={
  can:{name:'음료 캔',options:[...round(66,145,'#ef9734',45,90,70,250),
    select('drops','물방울','on',{on:'표시',off:'끄기'})]},
  cosmetic:{name:'크림 용기',options:[...round(84,67,'#c9adcf',44,130,36,110),
    select('finish','마감','metal',{matte:'무광',gloss:'유광',metal:'금속 테두리'})]},
  macbook:{name:'노트북',options:[number('widthMm','가로',320,180,480),number('depthMm','깊이',222,120,360),
    number('heightMm','두께',17.25,7,45),color('#444852')]},
  phone:{name:'스마트폰',options:[number('widthMm','가로',74,58,94),number('depthMm','두께',8.2,5,14),
    number('heightMm','높이',156,120,190),color('#6597c1'),number('cornerMm','모서리 반경',10,4,14,'mm',true)]},
  perfume:{name:'향수',options:[number('widthMm','가로',78,48,104),number('depthMm','깊이',58,36,92),
    number('heightMm','높이',118,80,166),color('#e49055'),number('fill','채움',68,0,100,'%',true)]},
};

export function describeOptions(id) {
  if (!Object.hasOwn(catalog,id)) throw new RangeError('등록되지 않은 상품');
  return structuredClone(catalog[id].options);
}

export function productOptions(id) {
  return Object.fromEntries(describeOptions(id).map(o=>[o.key,o.value]));
}

export function optionIssues(id,options) {
  const issues=[];
  const issue=(key,hint)=>issues.push({path:'product.options.'+key,reason:'상품 옵션을 확인하세요.',hint});
  const specs=describeOptions(id);
  for (const key of Object.keys(options)) {
    if (!specs.some(o=>o.key===key)) issue(key,catalog[id].name+'에서 사용할 수 없는 항목입니다.');
  }
  for (const {key,type,optional,min,max,choices,unit,linked} of specs) {
    if (optional && !Object.hasOwn(options,key)) continue;
    const v=options[key];
    if (type==='color' && !(typeof v==='string' && /^#[a-f0-9]{6}$/i.test(v))) issue(key,'#RRGGBB 형식으로 입력하세요.');
    if (type==='number' && !(Number.isFinite(v) && v>=min && v<=max)) issue(key,min+'~'+max+' '+unit+' 범위로 입력하세요.');
    if (type==='select' && !(typeof v==='string' && Object.hasOwn(choices,v))) issue(key,Object.values(choices).join(' / '));
    if (linked && v!==options[linked]) issue(key,'원형 용기의 깊이와 지름을 맞춰 주세요.');
  }
  if (id==='can' && (options.heightMm<options.widthMm*1.5 || options.heightMm>options.widthMm*3.5)) {
    issue('heightMm','높이는 지름의 1.5~3.5배여야 합니다.');
  }
  return issues;
}

export const productDefinition=(id,create)=>({
  id,defaults:productOptions(id),validate:options=>!optionIssues(id,options).length,create,
});
