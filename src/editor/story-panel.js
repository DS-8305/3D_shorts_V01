import { cropPhoto } from './photo-crop.js';
import { validPhoto } from '../brand/photo.js';
import { bindRetouch } from './retouch.js';
import { buildView,inferView,inferSolid } from './relief-view.js';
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
  const src=validPhoto(photo.src)?photo.src:cropPhoto(source,full(source));
  return {...photo,src,source,rect:full(source),mode:'original',tolerance:62,info:'저장된 사진'};
}

// Map pointer positions through letterboxing to the working raster.
function bindRegion(canvas,commit) {
  let start,source,view,selectionRect;
  const offset=el('Offset');
  function point(event) {
    const {left,top,width,height}=canvas.getBoundingClientRect();
    const k=Math.min(width/view.w,height/view.h);
    const pos=(n,space,max)=>Math.round(Math.min(max,Math.max(0,(n-space/2)/k+max/2)));
    return {x:pos(event.clientX-left,width,view.w),y:view.y+pos(event.clientY-top,height,view.h)};
  }
  function paint({x,y,w,h}) {
    const g=canvas.getContext('2d');
    g.setTransform(canvas.width/view.w,0,0,canvas.height/view.h,0,0);
    g.clearRect(0,0,view.w,view.h);
    g.drawImage(source,0,view.y,view.w,view.h,0,0,view.w,view.h);
    g.fillStyle='#080a12ad';
    g.beginPath();
    g.rect(0,0,view.w,view.h);
    g.rect(x,y-view.y,w,h);
    g.fill('evenodd');
    g.lineWidth=Math.max(1,Math.max(view.w,view.h)/180);
    g.strokeStyle='#c0f584';
    g.strokeRect(x,y-view.y,w,h);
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
    else paint(selectionRect);
  };
  canvas.onpointercancel=()=>{start=null;paint(selectionRect);};
  offset.oninput=()=>{
    start=null;
    view.y=offset.valueAsNumber;
    paint(full(source));
  };
  return item=>{
    start=null;
    source=item?.source;
    el('Position').hidden=!item?.page;
    if(!source) return;
    view=full(source);
    selectionRect=item.rect;
    if(item.page){
      view.h=Math.min(source.height,Math.round(source.width*1.6));
      offset.max=source.height-view.h;
      offset.value=item.rect.h===source.height?0:Math.round(item.rect.y+(item.rect.h-view.h)/2);
      view.y=offset.valueAsNumber;
    }
    const k=Math.min(1,1440/Math.max(view.w,view.h));
    canvas.width=Math.max(1,Math.round(view.w*k));
    canvas.height=Math.max(1,Math.round(view.h*k));
    paint(item.rect);
  };
}

export function bindStory({read,pause,load,movie}) {
  const dialog=el('Dialog'),files=el('Files'),preview=el('Preview'),image=el('Image');
  const model=el('Model'),description=el('Text'),region=el('Region'),speed=el('Speed');
  const build=el('Build'),amount=el('Amount'),finish=el('Finish');
  const spin=el('Spin');
  const raised=()=>items.length===1 && build.checked;
  const inputs={name:el('Brand'),productName:el('Name'),wordmark:el('Word'),tagline:el('Tag')};
  let items=[],index=0,revision=0,variant=0,busy=false,custom=false,ink;
  const touch=bindRetouch(strokes=>change({strokes}));
  el('Retouch').onclick=()=>touch(...buildView(items[index],true));
  const chooseRegion=bindRegion(region,rect=>change({rect}));
  const quick=document.getElementById('quickStory');
  for(const [id,product] of Object.entries(catalog)) model.add(new Option(product.name,id));
  model.add(new Option('립 틴트 · 투명 사각','lipTint'));
  for(const rate of rates) speed.add(new Option(rate+' fps',rate));
  el('Movie').hidden=el('Scan').hidden=!token;

  let inference;
  el('Skip').onclick=()=>inference?.abort();
  async function analyze(item) {
    if(!token || item.page && item.rect.h>item.rect.w*3) return;
    el('Skip').textContent='AI 분석을 건너뛰고 윤곽 사용';
    note('PC에서 제품 경계와 깊이를 분석하고 있습니다…');
    const controller=inference=new AbortController();
    el('Skip').hidden=false;
    try { item.vision=await inferView(item,token,controller.signal); }
    catch { item.vision=undefined;item.skipped=controller.signal.aborted; }
    finally {
      if(inference===controller){
        inference=undefined;
        el('Skip').hidden=true;
      }
    }
  }
  function view(item) {
    if(!item || !raised()) return item;
    return item.view??=buildView(item);
  }
  function method(item) {
    const enabled=raised(),active=view(item);
    el('Method').hidden=items.length!==1;
    el('Turn').hidden=!enabled;
    spin.disabled=!active?.cut || !(token || active?.solid);
    if(enabled && spin.disabled) spin.checked=false;
    el('Template').hidden=el('Reason').hidden=enabled;
    el('Retouch').hidden=!enabled;
    el('Material').hidden=el('Depth').hidden=el('Analysis').hidden=!enabled;
    el('Caption').placeholder=enabled?'도입 장면에 표시할 한 줄':'비워 두면 대표 문구 사용';
    el('ColorLabel').textContent=enabled?'배경 색조':'제품 색상';
    el('Mask').options[0].disabled=el('Mask').options[0].hidden=!enabled||!item?.vision;
    el('AmountValue').value=amount.value;
    if(enabled){
      if(spin.checked){
        el('Analysis').classList.remove('warning');
        el('Analysis').textContent=(active.solid?'저장된 3D 모델 사용. ':'적용할 때 이 PC에서 3D 모델을 만듭니다. ')+
          '옆면과 뒷면의 형태와 무늬는 AI 추정입니다. 상품 한 개만 남기면 더 정확합니다. 입체감 60이 추정 두께입니다.';
        return;
      }
      const text=active.depth?'AI가 추정한 깊이':'윤곽으로 추정한 깊이';
      el('Analysis').classList.toggle('warning',!active.cut);
      el('Analysis').textContent=(active.cut?'': '배경도 함께 보입니다. 영역 지정 또는 감도를 조정하세요. ')+
        text+'와 사진의 색·무늬를 사용합니다. 보이지 않는 뒷면은 회전 범위에서 제외합니다.'+
        (!token&&!active.solid?' 새 360° 모델은 Windows 실행기로 만들 수 있습니다.':'')+
        (item.vision && !item.vision.turn?' 360°를 만들려면 npm run setup:vision으로 모델을 설치하세요.':'')+
        (!active.depth&&token&&!item.page&&!item.skipped?' AI 분석을 사용하려면 모델 설치를 확인하세요.':'');
    }
  }
  spin.onchange=()=>method(items[index]);
  build.onchange=()=>{if(!custom) suggest();show(index);};
  amount.oninput=()=>{el('AmountValue').value=amount.value;};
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
  function sampling(on) {
    el('Sample').setAttribute('aria-pressed',String(on));
    el('Sample').textContent=on?'취소':'색 찍기';
    image.classList.toggle('sample',on);
    if(on) note('사진에서 제품 색상으로 쓸 부분을 누르세요.');
    else if(image.dataset.picking) note();
    image.dataset.picking=on?'1':'';
  }
  el('Sample').onclick=()=>sampling(!image.dataset.picking);
  image.onclick=e=>{
    if(!image.dataset.picking || !image.naturalWidth || busy) return;
    const {left,top,width,height}=image.getBoundingClientRect();
    const w=image.naturalWidth,h=image.naturalHeight,k=Math.min(width/w,height/h);
    const x=Math.floor((e.clientX-left-width/2)/k+w/2);
    const y=Math.floor((e.clientY-top-height/2)/k+h/2);
    if(x<0||y<0||x>=w||y>=h) return note('제품 안쪽을 선택하세요.');
    const c=Object.assign(document.createElement('canvas'),{width:5,height:5});
    const g=c.getContext('2d');
    g.drawImage(image,2-x,2-y);
    const alpha=g.getImageData(0,0,5,5).data;
    if(alpha[51]<128) return note('투명한 영역입니다. 다른 지점을 선택하세요.');
    const item=items[index],rect=view(item).sampleRect??item.rect;
    const sx=Math.floor(rect.x+(x+.5)*rect.w/w),sy=Math.floor(rect.y+(y+.5)*rect.h/h);
    g.clearRect(0,0,5,5);
    g.drawImage(item.source,2-sx,2-sy);
    const data=g.getImageData(0,0,5,5).data;
    const channels=[[],[],[]];
    for(let i=0;i<data.length;i+=4){
      if(data[i+3]<128) continue;
      for(let j=0;j<3;j++) channels[j].push(data[i+j]);
    }
    if(!channels[0].length) return note('투명한 영역입니다. 다른 지점을 선택하세요.');
    const hex='#'+channels.map(a=>a.sort((b,c)=>b-c)[Math.floor(a.length/2)].toString(16).padStart(2,'0')).join('');
    el('Color').value=hex;
    custom=true;
    sampling(false);
    note('사진에서 선택한 제품 색상 '+hex.toUpperCase());
  };
  function crop(on) {
    sampling(false);
    el('Sample').disabled=el('Retouch').disabled=on;
    region.hidden=!on;
    image.hidden=on || !items.length;
    el('Crop').setAttribute('aria-pressed',String(on));
    el('Crop').textContent=on?'선택 취소':'영역 지정';
    chooseRegion(on?items[index]:null);
    el('Info').textContent=on?'사용할 영역을 드래그하세요.':view(items[index])?.info??'';
  }
  function show(i) {
    index=Math.max(0,Math.min(items.length-1,i));
    const item=items[index];
    method(item);
    crop(false);
    el('Strip').replaceChildren(...items.map((photo,n)=>{
      const {src}=view(photo);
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
    const active=view(item);
    image.src=active.src;
    el('Mask').value=active.mode;
    el('Control').hidden=active.mode==='original';
    el('Sensitivity').value=el('Value').value=item.tolerance;
    el('Caption').value=item.caption;
  }
  async function change(patch) {
    if(busy) return;
    const item={...items[index],...patch,view:undefined};
    const ticket=revision;
    note();
    try {
      if(patch.rect) {
        item.strokes=undefined;
        item.vision=undefined;
        item.viewMode=undefined;
        if(raised() && token) {
          lock(true);
          await analyze(item);
          if(ticket!==revision) return;
          note();
        }
      }
      processPhoto(item);
      if(raised()) view(item);
      items[index]=item;
      if(index===0&&!custom) suggest();
    } catch(e) {note(e.message,true);}
    finally {if(ticket===revision) lock(false);}
    if(ticket===revision) show(index);
  }
  function fill(brand) {
    ink=brand.color;
    for(const [key,input] of Object.entries(inputs)) input.value=brand[key];
  }
  function suggest() {
    const {id,reason}=suggestProduct(description.value,items[0]?.shape);
    model.value=id??'';
    el('Reason').textContent=reason;
    const cover=items[0];
    if(cover?.colors) el('Color').value=(id==='lipTint' && cover.shape?.pigment?.color)||cover.colors[0];
    if(id==='lipTint') el('Reason').textContent+=' · 내용물 색상 '+el('Color').value.toUpperCase();
    variant=0;
    // A silhouette alone is not evidence for a semantic product name.
    const copyId=raised()?suggestProduct(description.value,null).id:id;
    fill(composeCopy(description.value,copyId));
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
        if(!items.length && incoming.length===1){
          await analyze(item);
          if(ticket!==revision) return;
          item.view=buildView(item);
          spin.checked=!!(item.vision?.turn && item.view.cut);
        }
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
      if(items[first].page) crop(true);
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
    const relief=base.story?.relief;
    spin.checked=!!relief?.solid;
    build.checked=!base.story||!!relief;
    amount.value=relief?.amount??60;
    finish.value=relief?.finish??'auto';
    if(relief) {
      items[0].savedDepth=relief.depth;
      items[0].viewMode='original';
      items[0].view={src:base.story.items[0].src,depth:relief.depth,solid:relief.solid,mode:'original',cut:true,info:'저장된 사진'};
    }
    description.value='';
    el('Ocr').textContent=token?'추가한 사진에서 Windows가 글자를 읽습니다.':'상품 설명을 붙여 넣고 다시 분석하세요. 자동 인식은 Windows 편집기에서 지원합니다.';
    speed.value=base.story?base.output.fps:120;
    custom=!!base.story;
    variant=0;
    if(custom){
      model.value=base.story.photosOnly&&!relief?'':base.product.options.container==='tint'?'lipTint':base.product.id;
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
    const active=view(items[0]);
    const relief=raised()?{amount:amount.valueAsNumber,finish:finish.value,
      ...(active.depth?{depth:active.depth}:{})}:undefined;
    const turn=relief && spin.checked && !spin.disabled;
    if(turn && active.solid) relief.solid=active.solid;
    const photos=relief?[{src:active.src,caption:items[0].caption}]:items;
    const next=parseProject(makeStory(read(),{id:model.value,items:photos,relief,brand,color:el('Color').value,fps:Number(speed.value)}));
    if(turn && !active.solid && !Array.isArray(next)) next.direction.overrides=[];
    const issue=Array.isArray(next)?next[0]:copyIssues(next)[0];
    if(issue) return note(copyHint(issue),true);
    const ticket=revision;
    lock(true);
    try {
      await preparePhoto(next.story);
      if(ticket!==revision) return;
      if(turn && !active.solid){
        const controller=inference=new AbortController();
        note('이 PC에서 옆면과 뒷면을 추정하고 있습니다. 잠시 기다려 주세요…');
        el('Skip').textContent='360° 생성 취소';
        el('Skip').hidden=false;
        try {
          const solid=await inferSolid(photoImage(next.story.items[0]),token,controller.signal);
          if(ticket!==revision || controller.signal.aborted) return;
          next.story.relief.solid=solid;
          if(Array.isArray(parseProject(next))) throw Error('360° 모델이 올바르지 않습니다. 윤곽을 확인하세요.');
          active.solid=solid;
        } catch(e) {
          if(controller.signal.aborted){
            if(ticket===revision) note('360° 생성을 취소했습니다. 설정을 바꾼 뒤 다시 적용하세요.');
            return;
          }
          throw e;
        } finally {
          if(inference===controller) {
            inference=undefined;
            el('Skip').hidden=true;
            el('Skip').textContent='AI 분석을 건너뛰고 윤곽 사용';
          }
        }
      }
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
    inference?.abort();
    inference=undefined;
    el('Skip').hidden=true;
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
  el('Mask').onchange=e=>change(raised()?{viewMode:e.target.value}:{mode:e.target.value});
  el('Sensitivity').oninput=e=>{el('Value').value=e.target.value;};
  el('Sensitivity').onchange=e=>change({tolerance:e.target.valueAsNumber});
  el('Caption').oninput=e=>{items[index].caption=e.target.value;};
  el('Suggest').onclick=()=>{custom=false;note();suggest();};
  el('Variant').onclick=()=>{
    inputs.tagline.value=composeCopy(description.value,raised()?suggestProduct(description.value,null).id:model.value,++variant).tagline;
    custom=true;
  };
  for(const input of [...Object.values(inputs),el('Color')]) input.oninput=()=>{custom=true;};
  model.onchange=()=>{
    if(!custom) {
      fill(composeCopy(description.value,model.value));
      const cover=items[0];
      if(cover?.colors) el('Color').value=(model.value==='lipTint' && cover.shape?.pigment?.color)||cover.colors[0];
    }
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
    el('Summary').textContent=project.story?.relief?.solid?'AI 360° · 구성 편집':project.story?.relief?'사진 입체화 · 구성 편집':count?'사진 '+count+'장 · 구성 편집':'한 장으로 입체화 · 최대 6장';
  }
  return {open,sync};
}
