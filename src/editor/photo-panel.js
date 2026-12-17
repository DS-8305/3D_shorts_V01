import { palette,surfaces } from '../brand/photo.js';
import { photoImage,preparePhoto } from '../brand/photo-image.js';
import { bindCrop,cropPhoto } from './photo-crop.js';

const el=id=>document.getElementById(id);
function placement(select,id,mode) {
  const option=select.options[1];
  option.disabled=option.hidden=!surfaces[id];
  option.textContent=surfaces[id]||'상품 표면';
  select.value=mode;
}

function colors(image) {
  const c=document.createElement('canvas');
  c.width=c.height=96;
  const g=c.getContext('2d');
  g.drawImage(image,0,0,96,96);
  return palette(g.getImageData(0,0,96,96).data);
}

export async function openImage(file) {
  if (!file || file.size>25*1024*1024) throw Error('25 MiB 이하의 사진 한 장을 선택하세요.');
  const bytes=new Uint8Array(await file.slice(0,12).arrayBuffer());
  const header=String.fromCharCode(...bytes);
  if (!(header.startsWith('\xff\xd8\xff') || header.startsWith('\x89PNG\r\n\x1a\n') ||
    (header.startsWith('RIFF') && header.endsWith('WEBP')))) {
    throw Error('JPG, PNG 또는 WebP 사진을 선택하세요.');
  }
  const image=new Image();
  image.src=URL.createObjectURL(file);
  try {
    await image.decode();
    if (image.width*image.height>48000000) throw Error();
    return image;
  } catch {
    URL.revokeObjectURL(image.src);
    throw Error('사진을 읽지 못했습니다. 4,800만 화소 이내의 정상 파일을 선택하세요.');
  }
}

export function bindPhotoPanel({read,change,pause,multiple}) {
  const panel=el('photoPanel'),dialog=el('photoDialog'),hint=el('photoHint'),file=el('photoInput');
  const crop=bindCrop();
  let source,last,original,revision=0;
  function edit(fn) {
    const next=structuredClone(read());
    fn(next);
    change(next);
  }
  async function choose(file) {
    const request=++revision;
    const id=read().product.id;
    try {
      const image=await openImage(file);
      if (request!==revision || id!==read().product.id || panel.hidden) {
        URL.revokeObjectURL(image.src);
        return;
      }
      pause();
      original=file;
      source=image;
      dialog.showModal();
      placement(el('cropMode'),read().product.options.container==='tint'?null:id,read().photo?.mode??'ending');
      crop.init(image);
    } catch (error) {
      if (request===revision) hint.textContent=error.message;
    }
  }
  el('photoPick').onclick=()=>file.click();
  const pick=files=>files.length>1 ? multiple([...files]) : files.length && choose(files[0]);
  file.onchange=()=>{
    pick(file.files);
    file.value='';
  };
  document.addEventListener('paste',event=>{
    if (panel.hidden || document.querySelector('dialog[open]')) return;
    const files=[...(event.clipboardData?.files??[])].filter(f=>f.type.startsWith('image/'));
    if (!files.length) return;
    event.preventDefault();
    pick(files);
  });
  panel.ondragover=e=>{e.preventDefault();panel.classList.add('drag');};
  panel.ondragleave=()=>panel.classList.remove('drag');
  panel.ondrop=e=>{
    e.preventDefault();
    panel.classList.remove('drag');
    pick(e.dataTransfer.files);
  };
  el('photoLift').onclick=()=>{
    if(!original) return;
    const file=original;
    dialog.close();
    multiple([file]);
  };
  el('photoCancel').onclick=()=>dialog.close();
  dialog.onclose=()=>{
    revision++;
    el('cropImage').removeAttribute('src');
    if (source) URL.revokeObjectURL(source.src);
    source=original=null;
  };
  el('photoApply').onclick=async()=>{
    const rect=crop.read();
    if (!source || !rect) return;
    const request=revision;
    el('photoApply').disabled=true;
    try {
      const photo={src:cropPhoto(source,rect),mode:el('cropMode').value};
      const image=await preparePhoto(photo);
      if (!dialog.open || request!==revision) return;
      if (!colors(image).length) throw Error('선택 영역이 투명합니다. 상품이 보이는 부분을 선택하세요.');
      dialog.close();
      edit(next=>{next.photo=photo;});
    } catch(error) {
      el('cropStatus').textContent=error.message;
      el('photoApply').disabled=false;
    }
  };
  el('photoMode').onchange=e=>edit(next=>{next.photo.mode=e.target.value;});
  el('photoRemove').onclick=()=>edit(next=>{delete next.photo;});
  return project=>{
    const {photo,product}=project;
    panel.hidden=project.direction.duration==='v2' || !!project.story;
    el('photoRemove').hidden=el('photoTools').hidden=!photo;
    panel.classList.toggle('attached',!!photo);
    el('photoPickLabel').textContent=photo?'상품 사진 교체':'상품 사진 넣기';
    if (photo) placement(el('photoMode'),product.options.container==='tint'?null:product.id,photo.mode);
    if (last===photo?.src) return;
    last=photo?.src;
    const buttons=el('photoColors');
    buttons.replaceChildren();
    if (!photo) {
      el('photoThumb').removeAttribute('src');
      hint.textContent='JPG · PNG · WebP 선택, 끌어 놓기 또는 Ctrl+V';
      return;
    }
    const image=photoImage(photo);
    hint.textContent=image.width+' × '+image.height+' px · 선택 영역만 저장';
    el('photoThumb').src=photo.src;
    for (const color of colors(image)){
      const chip=document.createElement('button');
      chip.title=color.toUpperCase();
      chip.setAttribute('aria-label',chip.title+' 적용');
      chip.style.backgroundColor=color;
      chip.onclick=()=>edit(next=>{
        const target=el('paletteTarget').value==='brand'?next.brand:next.product.options;
        target.color=color;
      });
      buttons.append(chip);
    }
  };
}
