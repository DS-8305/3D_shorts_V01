import { catalog,productOptions,tubeOptions } from '../products/catalog.js';

const types={
  lipTint:/립틴트|틴트|립글로[스즈]|리퀴드립|립오일|아이시글로우|icyglow|lip(?:tint|gloss|oil)|liquidlip/,
  smartwatch:/스마트워치|스마트시계|smartwatch|갤럭시워치|애플워치/,
  earbuds:/버즈|이어폰|이어버드|이어팟|에어팟|earbuds?|airpods?/,
  macbook:/노트북|맥북|랩톱|macbook|laptop|notebook/,
  phone:/스마트폰|휴대폰|핸드폰|아이폰|(?<!쿠|어|헤드|마이크로)폰|갤럭시s|iphone|smartphone/,
  sneaker:/스니커즈|운동화|러닝화|런닝화|러너|러닝슈즈|신발|sneaker|runner|shoes/,
  perfume:/향수|퍼퓸|오드뚜왈렛|오드파르[퓸팽]|parfum|perfume|fragrance/,
  cosmetic:/수분크림|보습|크림|화장품|밤크림|마스크팩|cream|cosmetic/,
  can:/음료|맥주|소다|스파클링|탄산|주스|콜라|사이다|에너지드링크|sparkling|soda|beer/,
  car:/전기차|자동차|스포츠카|세단|쿠페|suv|sedan|coupe/,
  watch:/손목시계|아날로그|시계|워치|watch|chronograph/,
};
export function suggestProduct(text,found) {
  const words=text.toLowerCase().replace(/\s/g,'');
  const match=Object.keys(types).find(id=>types[id].test(words));
  if(match==='watch' && /(?:워치|watch)/.test(words) && /(?:[01]?\d|2[0-3]):[0-5]\d/.test(words)) {
    return {id:'smartwatch',reason:'워치와 디지털 시각을 확인했습니다.'};
  }
  if(match) return {id:match,reason:'설명에서 ‘'+words.match(types[match])[0]+'’ 확인'};
  if(found?.pigment?.tube) return {id:'lipTint',reason:found.pigment.repeated
    ?'길쭉한 립 컬러 영역을 여러 개 감지했습니다. 용기를 확인하세요.'
    :'색상 영역 양옆의 밝은 테두리를 보고 추정했습니다. 용기를 확인하세요.'};
  if(!found?.ok) return {id:null,reason:'윤곽이 불명확해 사진 중심으로 구성합니다.'};
  const {ratio:r,stripes:s,occupancy:fill}=found;
  const neck=(s[0]+s[1]+s[2])/3,mid=(s[4]+s[5]+s[6])/3;
  const bottom=(s[8]+s[9])/2;
  let id;
  if(r<.8 && neck<mid*.61 && bottom>.62) id='perfume';
  else if(r<.8 && Math.min(bottom,neck)<mid*.72) id=fill<.63?'watch':'smartwatch';
  else if(r<.8) id=fill>.97 && s[0]>.96 && r>.51 ? 'phone':'can';
  else if(r>=2.2) id='car';
  else if(r>1.9) id=neck<.46 && mid<.82?'sneaker':'car';
  else if(r>1.25 && neck<.52 && bottom>.64) id='sneaker';
  else if(r>1.22 && fill>.85 && s[0]>.81) id='macbook';
  else if(r>.8 && fill<.63) id='earbuds';
  else if(r>.86 && r<1.15 && fill>.72 && fill<.9) id='smartwatch';
  else id='cosmetic';
  return {id,reason:'윤곽의 가로/세로 '+r.toFixed(2)+' · 형태 추정, 상품 종류를 확인하세요.'};
}

const phrases={
  lipTint:['투명한 빛에 담은 컬러','한 번의 터치로 더하는 윤기','입술 위에 머무는 빛'],
  can:['한 모금의 즐거움','기분 전환이 필요한 순간','오늘의 한 모금'],
  phone:['손안에 펼치는 나의 하루','화면 속 작은 디테일','일상을 담는 한 장면'],
  macbook:['아이디어를 펼치는 순간','책상 위 나만의 공간','오늘의 작업을 시작하세요'],
  perfume:['나만의 향을 남기다','오늘을 기억할 향기','한 방울의 여운'],
  cosmetic:['하루 끝의 작은 루틴','손끝에서 시작되는 케어','피부를 위한 오늘의 시간'],
  smartwatch:['손목에서 시작하는 하루','한눈에 보는 나의 시간','오늘의 리듬을 만나다'],
  watch:['시간을 담은 디테일','손목 위의 한 장면','나만의 시간을 새기다'],
  earbuds:['두 귀에 담는 나만의 시간','오늘의 플레이리스트','음악과 함께 걷는 길'],
  sneaker:['한 걸음마다 나답게','오늘을 걷는 방식','발끝에서 시작하는 하루'],
  car:['도로 위의 한 장면','선이 만드는 인상','다음 여정을 시작하세요'],
  other:['가까이에서 보는 디테일','한눈에 살펴보세요','일상에 더하는 한 가지'],
};
const exclude=/할인|특가|배송|구매|쿠폰|적립|증정|최저|최고|보장|무료|의약|치료|완치|효능|인증|원산지|판매자|연락처|고객센터|[₩%$@]|https?|www\.|\d[,\d]*원|0\d{1,2}[- ]?\d{3,4}[- ]?\d{4}/i;
export function composeCopy(text,id,variant=0) {
  const lines=[...new Set(text.normalize('NFC').replace(/([A-Z]{2,})\.([A-Z]{3,})/g,'$1$2').split(/[\n|•]/).map(v=>v.replace(/\s+/g,' ').trim())
    .filter(v=>v.length>=2 && v.length<=36 && !exclude.test(v)))];
  const brand=lines.find(s=>/^[A-Z][A-Z0-9 &.-]{1,23}$/.test(s)&&!types[id]?.test(s.toLowerCase()));
  const spec=lines.join(' ').match(/\d{1,4}(?:\.\d+)?\s?(?:ml|kg|gb|tb|mm|인치|그램|리터|g\b)/i)?.[0];
  const candidate=lines.find(s=>s.length<=21 && types[id]?.test(s.replace(/\s/g,'').toLowerCase()))
    ??lines.find(s=>s!==brand && s.length<=18 && !s.includes(spec??'\0') && /[가-힣a-z]/i.test(s));
  const productName=candidate||catalog[id]?.name||(id==='lipTint'?'립 틴트':'오늘의 아이템');
  const hooks=phrases[id]??phrases.other;
  const feature=lines.find(s=>s!==candidate && s!==brand && s.length>=6 && s.length<=23 && /[가-힣]/.test(s));
  const flavor=productName.match(/유자|레몬|라임|사과|자몽|복숭아|청포도/)?.[0];
  const material=lines.join(' ').match(/스테인리스|실리콘|가죽|알루미늄|세라믹|티타늄|메시|오크|원목/)?.[0];
  const hook=id==='can' && flavor ? flavor+' 한 모금으로 기분 전환'
    : material ? material+' 디테일을 가까이' : spec ? spec+' · '+hooks[0] : hooks[0];
  const choices=[hook,feature||hooks[1],hooks[2]];
  const word=lines.find(s=>s!==brand&&/^[A-Z][A-Z0-9 -]{1,11}$/.test(s));
  return {name:brand||'PICK',productName,wordmark:word||spec||(id==='lipTint'?'LIP TINT':'DETAIL'),tagline:choices[variant%3],color:'#f5d495'};
}

export function makeStory(base,{id,items,brand,color,fps=120,photosOnly=false,relief}) {
  const tint=id==='lipTint';
  const model=tint?'cosmetic':id||base.product.id;
  const same=base.story && !!base.story.relief===!!relief && !!base.story.relief?.solid===!!relief?.solid && base.product.id===model && (!id || (base.product.options.container==='tint')===tint);
  const options=same?{...base.product.options}:tint?tubeOptions():productOptions(model);
  if(color) options.color=color;
  return {
    schemaVersion:1,product:{id:model,options},brand:{...brand},
    story:{items:items.map(({src,caption})=>({src,caption})),photosOnly:!!relief||photosOnly||!id,...(relief?{relief}:{})},
    output:{size:'fhd',aspect:'9:16',fps,formats:['mp4','html','png']},
    direction:{style:base.direction.style,background:base.direction.background,duration:20,
      overrides:same && base.direction.duration===20 ? structuredClone(base.direction.overrides) : []},
    audio:{...base.audio},seed:base.seed,
  };
}
