import { preparePhoto,photoImage } from '../brand/photo-image.js';
import { copyIssues,copyHint } from '../brand/preflight.js';
import { catalog } from '../products/catalog.js';
import { parseProject } from '../project/schema.js';
import { rates } from '../project/profile.js';
import { openImage } from './photo-panel.js';
import { importPhoto,processPhoto,readRaster,pageTiles } from './story-images.js';
import { composeCopy,makeStory,suggestProduct } from './recommend.js';

const el=id=>document.getElementById('story'+id);
const full=source=>({x:0,y:0,w:source.width,h:source.height});
const token=document.querySelector('meta[name="studio-session"]')?.content;

async function readWords(source) {
  const response=await fetch('/api/read-text',{
    method:'POST',headers:{'Content-Type':'application/json','X-Studio-Token':token},
    body:JSON.stringify({jpeg:readRaster(source)}),
  });
  if(!response.ok) throw Error('글자를 읽지 못했습니다.');
  return (await response.json()).text.trim();
}

function reopen(photo) {
  const image=photoImage(photo);
  const source=Object.assign(document.createElement('canvas'),{width:image.width,height:image.height});
  source.getContext('2d').drawImage(image,0,0);
  return {...photo,source,rect:full(source),mode:'original',tolerance:62,info:'저장된 사진'};
}

// Map pointer positions through letterboxing to the working raster.
function bindRegion(canvas,commit) {
  let start,source;
  function point(event) {
    const {left,top,width,height}=canvas.getBoundingClientRect();
    const k=Math.min(width/source.width,height/source.height);
    const pos=(n,space,max)=>Math.round(Math.min(max,Math.max(0,(n-space/2)/k+max/2)));
    return {x:pos(event.clientX-left,width,source.width),y:pos(event.clientY-top,height,source.height)};
  }
  function paint({x,y,w,h}) {
    const g=canvas.getContext('2d');
    g.clearRect(0,0,canvas.width,canvas.height);
    g.drawImage(source,0,0);
    g.fillStyle='#080a12ad';
    g.beginPath();
    g.rect(0,0,source.width,source.height);
    g.rect(x,y,w,h);
    g.fill('evenodd');
    g.lineWidth=Math.max(1,Math.max(source.width,source.height)/180);
    g.strokeStyle='#c0f584';
    g.strokeRect(x,y,w,h);
  }
  function selection(event) {
    const {x,y}=point(event);
    return {x:Math.min(x,start.x),y:Math.min(y,start.y),w:Math.abs(x-start.x),h:Math.abs(y-start.y)};
  }
  canvas.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0) return;
    canvas.setPointerCapture(e.pointerId);
    start=point(e);
  };
  canvas.onpointermove=e=>{if(start && e.isPrimary) paint(selection(e));};
  canvas.onpointerup=e=>{
    if(!start || !e.isPrimary) return;
    const rect=selection(e);
    start=null;
    if(rect.w>=8 && rect.h>=8) commit(rect);
    else paint(full(source));
  };
  canvas.onpointercancel=()=>{start=null;};
  return item=>{
    start=null;
    source=item?.source;
    if(!source) return;
    canvas.width=source.width;
    canvas.height=source.height;
    paint(item.rect);
  };
}

export function bindStory({read,pause,load,movie}) {
  const dialog=el('Dialog'),files=el('Files'),preview=el('Preview'),image=el('Image');
  const model=el('Model'),description=el('Text'),region=el('Region'),speed=el('Speed');
  const inputs={name:el('Brand'),productName:el('Name'),wordmark:el('Word'),tagline:el('Tag')};
  let items=[],index=0,revision=0,variant=0,busy=false,custom=false,ink;
  const chooseRegion=bindRegion(region,rect=>change({rect}));
  const quick=document.getElementById('quickStory');
  for(const [id,product] of Object.entries(catalog)) model.add(new Option(product.name,id));
  for(const rate of rates) speed.add(new Option(rate+' fps',rate));
  el('Movie').hidden=el('Scan').hidden=!token;

  function note(message='',error=false) {
    el('Status').classList.toggle('error',error);
    el('Status').textContent=message;
  }
  function lock(on) {
    busy=on;
    el('Fields').disabled=on;
    el('Apply').disabled=el('Movie').disabled=on||!items.length;
    speed.disabled=on;
  }
  function crop(on) {
    region.hidden=!on;
    image.hidden=on || !items.length;
    el('Crop').setAttribute('aria-pressed',String(on));
    el('Crop').textContent=on?'선택 취소':'영역 지정';
    if(on) chooseRegion(items[index]);
    el('Info').textContent=on?'사용할 영역을 드래그하세요.':items[index]?.info??'';
  }
  function show(i) {
    index=Math.max(0,Math.min(items.length-1,i));
    const item=items[index];
    crop(false);
    el('Strip').replaceChildren(...items.map(({src},n)=>{
      const b=document.createElement('button');
      b.setAttribute('aria-pressed',String(n===index));
      const thumb=new Image();
      thumb.src=src;
      thumb.alt='사진 '+(n+1)+(n===0?' · 대표':'');
      b.append(thumb);
      b.onclick=()=>show(n);
      return b;
    }));
    el('Count').textContent=items.length+' / 6';
    el('Add').disabled=items.length===6;
    el('Pick').hidden=!!item;
    el('Tools').hidden=!item;
    el('Left').disabled=!index;
    el('Right').disabled=index===items.length-1;
    lock(busy);
    if(!item){
      image.removeAttribute('src');
      return;
    }
    image.src=item.src;
    el('Mask').value=item.mode;
    el('Control').hidden=item.mode==='original';
    el('Sensitivity').value=el('Value').value=item.tolerance;
    el('Caption').value=item.caption;
  }
  function change(patch) {
    const item={...items[index],...patch};
    note();
    try {
      processPhoto(item);
      items[index]=item;
      if(index===0&&!custom) suggest();
    } catch(e) {note(e.message,true);}
    show(index);
  }
  function fill(brand) {
    ink=brand.color;
    for(const [key,input] of Object.entries(inputs)) input.value=brand[key];
  }
  function suggest() {
    const {id,reason}=suggestProduct(description.value,items[0]?.shape);
    model.value=id??'';
    el('Reason').textContent=reason;
    if(items[0]?.colors) el('Color').value=items[0].colors[0];
    variant=0;
    fill(composeCopy(description.value,id));
  }
  function mergeText(lines) {
    description.value=[...new Set(lines.join('\n').split('\n').filter(Boolean))].join('\n').slice(0,9000);
  }
  async function scan(file) {
    if(!file || busy || !token) return;
    const ticket=revision;
    lock(true);
    let page;
    try {
      page=await openImage(file);
      if(ticket!==revision) return;
      const texts=[];
      for(const part of pageTiles(page)){
        note('상세페이지에서 글자 인식 중 · '+part.index+' / '+part.count);
        texts.push(await readWords(part.canvas));
        if(ticket!==revision) return;
      }
      if(!texts.some(Boolean)) throw Error('글자를 찾지 못했습니다. 설명을 붙여 넣으세요.');
      mergeText([...texts,description.value]);
      if(!custom) suggest();
      el('Ocr').textContent='상세페이지의 글자만 가져왔습니다. 이 이미지는 영상에 포함되지 않습니다.';
      note(custom?'수정한 설정을 유지했습니다. 문구를 바꾸려면 다시 분석하세요.':'');
    } catch(e) {
      if(ticket===revision) note(e.message,true);
    } finally {
      if(page) URL.revokeObjectURL(page.src);
      if(ticket===revision) lock(false);
    }
  }
  el('Scan').onclick=()=>el('Page').click();
  el('Page').onchange=e=>{scan(e.target.files[0]);e.target.value='';};
  async function add(incoming) {
    if(busy||!incoming.length) return;
    if(items.length+incoming.length>6) return note('사진은 최대 6장까지 추가할 수 있습니다.',true);
    const ticket=revision;
    lock(true);
    try {
      const added=[],texts=[];
      let missing=false;
      for(const [i,file] of incoming.entries()){
        note('사진 분석 중 · '+(i+1)+' / '+incoming.length);
        const item=await importPhoto(file);
        if(ticket!==revision) return;
        added.push(item);
        if(token) {
          note('PC에서 글자 인식 중 · '+(i+1)+' / '+incoming.length);
          try {texts.push(await readWords(item.source));}
          catch {missing=true;}
          if(ticket!==revision) return;
        }
      }
      const first=items.length;
      items.push(...added);
      mergeText([description.value,...texts]);
      if(token) el('Ocr').textContent=missing?'일부 사진의 글자를 읽지 못했습니다. 설명을 입력하고 다시 분석하세요.':
        texts.some(Boolean)?'Windows에서 읽은 글입니다. 잘못 읽은 부분을 고치고 다시 분석하세요.':'글자가 보이지 않습니다. 상품 설명을 입력해 보세요.';
      if(!custom) suggest();
      show(first);
      note(custom?'편집한 문구와 모델을 유지했습니다. 새로 추천받으려면 다시 분석하세요.':'');
    } catch(e) {
      if(ticket===revision) note(e.message,true);
    } finally { if(ticket===revision) lock(false); }
  }
  function open(incoming=[]) {
    if(dialog.open) return;
    pause();
    const base=read();
    revision++;
    items=base.story?.items.map(reopen)??[];
    description.value='';
    el('Ocr').textContent=token?'추가한 사진에서 Windows가 글자를 읽습니다.':'상품 설명을 붙여 넣고 다시 분석하세요. 자동 인식은 Windows 편집기에서 지원합니다.';
    speed.value=base.story?base.output.fps:120;
    custom=!!base.story;
    variant=0;
    if(custom){
      model.value=base.story.photosOnly?'':base.product.id;
      el('Color').value=base.product.options.color;
      fill(base.brand);
      el('Reason').textContent='저장한 설정입니다. 원본부터 다시 자르려면 사진을 교체하세요.';
    } else {
      el('Color').value=base.product.options.color;
      suggest();
    }
    lock(false);
    show(0);
    note();
    dialog.showModal();
    dialog.scrollTop=0;
    if(incoming.length) add(incoming);
  }
  async function apply(exportNow) {
    if(busy || !items.length) return;
    const brand={color:ink};
    for(const [key,input] of Object.entries(inputs)) brand[key]=input.value.trim();
    const next=parseProject(makeStory(read(),{id:model.value,items,brand,color:el('Color').value,fps:Number(speed.value)}));
    const issue=Array.isArray(next)?next[0]:copyIssues(next)[0];
    if(issue) return note(copyHint(issue),true);
    const ticket=revision;
    lock(true);
    try {
      await preparePhoto(next.story);
      if(ticket!==revision) return;
      load(next);
      dialog.close();
      if(exportNow) await movie();
    } catch(e) { if(ticket===revision) note(e.message,true); }
    finally { if(ticket===revision) lock(false); }
  }
  function move(to) {
    [items[index],items[to]]=[items[to],items[index]];
    if(!custom && (!index||!to)) suggest();
    show(to);
  }
  quick.onclick=()=>open();
  el('Close').onclick=()=>dialog.close();
  dialog.onclose=()=>{
    if(dialog.open) return;
    revision++;
    items=[];
    description.value='';
    show(0);
    chooseRegion(null);
    region.width=region.height=1;
  };
  el('Pick').onclick=el('Add').onclick=()=>files.click();
  files.onchange=()=>{add([...files.files]);files.value='';};
  for(const target of [preview,quick]){
    target.ondragover=e=>{e.preventDefault();target.classList.add('drag');};
    target.ondragleave=()=>target.classList.remove('drag');
    target.ondrop=e=>{
      e.preventDefault();
      target.classList.remove('drag');
      (dialog.open?add:open)([...e.dataTransfer.files]);
    };
  }
  dialog.addEventListener('paste',e=>{
    const pictures=[...e.clipboardData.files].filter(f=>f.type.startsWith('image/'));
    if(pictures.length){e.preventDefault();add(pictures);}
  });
  el('Delete').onclick=()=>{
    items.splice(index,1);
    if(!index && !custom) suggest();
    show(index);
  };
  el('Left').onclick=()=>move(index-1);
  el('Right').onclick=()=>move(index+1);
  el('Crop').onclick=()=>crop(region.hidden);
  el('Whole').onclick=()=>change({rect:full(items[index].source)});
  el('Mask').onchange=e=>change({mode:e.target.value});
  el('Sensitivity').oninput=e=>{el('Value').value=e.target.value;};
  el('Sensitivity').onchange=e=>change({tolerance:e.target.valueAsNumber});
  el('Caption').oninput=e=>{items[index].caption=e.target.value;};
  el('Suggest').onclick=()=>{custom=false;note();suggest();};
  el('Variant').onclick=()=>{
    inputs.tagline.value=composeCopy(description.value,model.value,++variant).tagline;
    custom=true;
  };
  for(const input of [...Object.values(inputs),el('Color')]) input.oninput=()=>{custom=true;};
  model.onchange=()=>{
    if(!custom) fill(composeCopy(description.value,model.value));
    custom=true;
    el('Reason').textContent=model.value?'직접 선택한 모델입니다.':'사진과 문구로만 구성합니다.';
  };
  el('Apply').onclick=()=>apply(false);
  el('Movie').onclick=()=>apply(true);
  el('Remove').onclick=()=>{
    const next=structuredClone(read());
    delete next.story;
    load(next);
  };
  function sync(project) {
    const count=project.story?.items.length;
    el('Start').hidden=project.direction.duration==='v2';
    el('Remove').hidden=!count;
    el('Summary').textContent=count?'사진 '+count+'장 · 구성 편집':'1~6장 · 배경 제거와 문구 추천';
  }
  return {open,sync};
}
