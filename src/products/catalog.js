const number=(key,label,value,min,max,unit='mm',optional=false)=>({key,label,value,min,max,unit,optional,type:'number'});
const select=(key,label,value,choices)=>({key,label,value,choices,optional:true,type:'select'});
const color=value=>({key:'color',label:'제품 색상',type:'color',value});
function round(d,h,tint,min,max,low,high) {
  return [number('widthMm','지름',d,min,max),{...number('depthMm','깊이',d,min,max),linked:'widthMm'},
    number('heightMm','높이',h,low,high),color(tint)];
}
const tint=(key,label,value)=>({key,label,type:'color',value});
const clock=value=>({key:'startTime',label:'시작 시각',type:'time',value});
const band=()=>number('bandMm','밴드 길이',164,130,220);
const thickness=()=>number('depthMm','두께',11,8,16);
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
  smartwatch:{name:'스마트워치',options:[
    number('widthMm','가로',41,36,48),number('heightMm','높이',46,42,52),thickness(),band(),color('#9dabb6'),
    tint('bandColor','밴드 색상','#274952'),tint('dialColor','표시 색상','#51e1c2'),
    select('face','문자판','rings',{rings:'활동 링',digits:'디지털'}),clock('10:08:53')]},
  earbuds:{name:'이어버드',options:[
    number('widthMm','가로',64,56,74),number('depthMm','깊이',39,35,46),
    number('heightMm','높이',38,32,46),color('#c5cbe7'),
    number('openingDeg','열림 각도',106,96,116,'°'),
    tint('leftColor','왼쪽 유닛','#edefff'),tint('rightColor','오른쪽 유닛','#edefff'),
    select('caseMode','공개 후','show',{show:'열어 두기',return:'복귀 후 닫기'})]},
  watch:{name:'아날로그 시계',options:[
    number('widthMm','지름',42,36,48),{...number('heightMm','높이',42,36,48),linked:'widthMm'},
    thickness(),color('#c59b63'),band(),
    select('band','밴드 재질','metal',{metal:'금속 링크',leather:'가죽'}),
    tint('bandColor','가죽 색상','#643724'),tint('dialColor','다이얼 색상','#103a37'),
    select('movement','바늘 동작','sweep',{sweep:'연속 이동',tick:'초 단위'}),clock('10:09:31')]},
  sneaker:{name:'스니커즈',options:[
    number('lengthMm','길이',275,230,310),number('widthMm','발볼',105,92,118),number('heightMm','높이',113,95,135),
    number('soleMm','밑창 두께',32,24,38),color('#dce7df'),tint('accentColor','포인트 색상','#ff642e'),
    tint('laceColor','끈 색상','#ffb68d'),{...select('pairs','배치','pair',{single:'한 짝',pair:'한 켤레'}),optional:false}]},
  car:{name:'자동차',options:[
    number('lengthMm','전장',4560,4100,4900),number('widthMm','전폭',1910,1750,2110),number('heightMm','전고',1390,1300,1550),
    color('#317d9a'),tint('rimColor','휠 색상','#aebdc7'),{...select('drive','차량 동작','roll',{roll:'전진 후 정지',park:'정차'}),optional:false}]},
};

// A tube is a cosmetics variant with its own proportions. Keep existing jar
// defaults and project identities stable when the discriminator is absent.
const tube=[
  {key:'container',type:'select',label:'용기',choices:{tint:'투명 사각 틴트'},value:'tint'},
  number('widthMm','폭',24,16,36),
  {...number('depthMm','깊이',24,16,36),linked:'widthMm'},
  number('heightMm','높이',84,55,132),color('#c45870'),
  number('relief','표면 굴곡',52,0,100,'%',true),
  select('finish','캡 마감','metal',{metal:'실버',matte:'무광'}),
];
export const tubeOptions=()=>Object.fromEntries(tube.map(s=>[s.key,s.value]));

export function describeOptions(id,options) {
  if(id==='cosmetic' && options?.container==='tint') return structuredClone(tube);
  if (!Object.hasOwn(catalog,id)) throw new RangeError('등록되지 않은 상품');
  return structuredClone(catalog[id].options);
}

export function productOptions(id) {
  return Object.fromEntries(describeOptions(id).map(o=>[o.key,o.value]));
}

export function optionIssues(id,options) {
  const issues=[];
  const issue=(key,hint)=>issues.push({path:'product.options.'+key,reason:'상품 옵션을 확인하세요.',hint});
  const specs=describeOptions(id,options);
  for (const key of Object.keys(options)) {
    if (!specs.some(o=>o.key===key)) issue(key,catalog[id].name+'에서 쓸 수 없습니다. 이 항목을 지우거나 해당 상품 설정을 여세요.');
  }
  for (const {key,type,optional,min,max,choices,unit,linked} of specs) {
    if (optional && !Object.hasOwn(options,key)) continue;
    const v=options[key];
    if (type==='time' && !(typeof v==='string' && /^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(v))) issue(key,'00:00:00~23:59:59 사이의 시각을 입력하세요.');
    if (type==='color' && !(typeof v==='string' && /^#[a-f0-9]{6}$/i.test(v))) issue(key,'#RRGGBB 형식으로 입력하세요.');
    if (type==='number' && !(Number.isFinite(v) && v>=min && v<=max)) issue(key,min+'~'+max+' '+unit+' 범위로 입력하세요.');
    if (type==='select' && !(typeof v==='string' && Object.hasOwn(choices,v))) issue(key,Object.values(choices).join(' / '));
    if (linked && v!==options[linked]) issue(key,'원형 제품의 치수를 지름에 맞춰 주세요.');
  }
  if(id==='cosmetic' && options.container==='tint' &&
    (options.heightMm<options.widthMm*2.5||options.heightMm>options.widthMm*5.5)) {
    issue('heightMm','높이는 폭의 2.5~5.5배로 맞추세요.');
  }
  if (id==='can' && (options.heightMm<options.widthMm*1.5 || options.heightMm>options.widthMm*3.5)) {
    issue('heightMm','높이는 지름의 1.5~3.5배여야 합니다.');
  }
  return issues;
}

export const productDefinition=(id,create)=>({
  id,defaults:productOptions(id),validate:options=>!optionIssues(id,options).length,create,
});
