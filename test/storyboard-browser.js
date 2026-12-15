import * as T from 'three';
import { createStudio } from '../src/engine/studio.js';

const viewport=document.createElement('canvas');

function sheet(width,height) {
  const canvas=document.createElement('canvas');
  canvas.width=width;
  canvas.height=height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.fillStyle='#131518';
  ctx.fillRect(0,0,width,height);
  const text=(s,x,y,size=16,color='#f4f5fa')=>{
    ctx.font='600 '+size+'px "Segoe UI", "Malgun Gothic", sans-serif';
    ctx.fillStyle=color;
    ctx.fillText(s,x,y);
  };
  return {ctx,text,jpeg:()=>canvas.toDataURL('image/jpeg',.93)};
}

function render(studio,frame,ctx,x,y,w,h) {
  studio.drawFrame(frame);
  ctx.drawImage(viewport,x,y,w,h);
  // Sample across the image, including the centre of each target.
  const pixels=ctx.getImageData(x,y,w,h).data;
  let min=255,max=0;
  for (let i=0;i<pixels.length;i+=52) {
    min=Math.min(min,pixels[i]);
    max=Math.max(max,pixels[i]);
  }
  if (max-min<14) throw Error('빈 프레임 의심 · '+frame);
}

function checkFraming(studio,row) {
  const {camera,product,film}=studio;
  const cut=film.cuts.find(c=>c.id===row.id);
  if (cut.detail) {
    const target=new T.Vector3(...cut.target.focus).project(camera);
    if (Math.abs(target.x)>.01 || Math.abs(target.y)>.01 || Math.abs(target.z)>1) throw Error('접사 지점 이탈 '+row.id);
  } else {
    const {min,max}=product.bounds;
    for (const x of [min.x,max.x]) for (const y of [min.y,max.y]) for (const z of [min.z,max.z]) {
      const q=new T.Vector3(x,y,z).project(camera);
      if (Math.abs(q.x)>.92 || Math.abs(q.y)>.92 || Math.abs(q.z)>1) throw Error('전체 구도 이탈 '+row.id);
      if (row.id==='hero') {
        const cue=film.titles[0],{width,height}=film.profile;
        const left=(1+q.x)*width*.5, top=(1-q.y)*height*.5;
        if (!cue.dedicated && left<cue.box.x+cue.box.width && top<cue.box.y+cue.box.height) throw Error('제목과 제품 겹침');
      }
    }
  }
}

export function storyboard({project,rows,heading}) {
  const studio=createStudio(viewport,project);
  const {width,height,fps}=studio.profile;
  const vertical=width<height;
  const w=vertical?216:384,h=vertical?384:216;
  const stride=h+52;
  const {ctx,text,jpeg}=sheet(216+3*(w+9),98+stride*rows.length);
  const issues=studio.issues;
  try {
    studio.resize(w*2,h*2);
    text(heading,20,37,22);
    text(width+' × '+height+'   /   '+fps+' fps   /   '+rows.length+'컷',20,66,14,'#c2f88b');
    ['시작','중간','끝'].forEach((label,k)=>text(label,202+k*(w+9),81,14,'#b8bec8'));
    for (const [i,row] of rows.entries()) {
      const y=94+i*stride;
      text(String(i+1).padStart(2,'0')+'   '+row.label,20,y+31,18,'#c2f88b');
      text(row.target,20,y+62,16);
      text(row.moveLabel+'   ·   '+row.actionLabel,20,y+89,14,'#d0d6de');
      text((row.startFrame/fps).toFixed(2)+' – '+(row.endFrame/fps).toFixed(2)+' s',20,y+118,14,'#a9b1c0');
      if (row.reason) text('대체 컷 적용',20,y+150,14,'#ffce87');
      if (row.id==='hero') text(issues.some(i=>i.path.startsWith('brand.'))?'제목 확인 필요':'제목 영역 정상',20,y+174,14,'#c2f88b');
      for (const [k,frame] of row.frames.entries()) {
        const x=202+k*(w+9);
        render(studio,frame,ctx,x,y,w,h);
        checkFraming(studio,row);
        text('#'+frame,x,y+h+21,14,'#a9b1c0');
      }
      const mid=row.frames[1];
      studio.drawFrame(mid);
      const first=viewport.toDataURL('image/jpeg',.9);
      studio.drawFrame(row.startFrame);
      studio.drawFrame(mid);
      if (viewport.toDataURL('image/jpeg',.9)!==first) throw Error('역순 재생이 다릅니다. '+row.id);
    }
    return { image:jpeg(), issues };
  } finally {
    studio.dispose();
  }
}

export function matrix({projects,titles}) {
  const cols=titles ? 2 : 3, w=titles ? 612 : 384, h=titles ? 530 : 384;
  const {ctx,text,jpeg}=sheet(12+(w+12)*cols,12+(h+62)*Math.ceil(projects.length/cols));
  for (const [i,{project,caption}] of projects.entries()) {
    const studio=createStudio(viewport,project);
    try {
      const x=12+i%cols*(w+12), y=12+Math.floor(i/cols)*(h+62);
      const r=studio.profile.width/studio.profile.height;
      const width=Math.round(Math.min(w,h*r)), height=Math.round(Math.min(h,w/r));
      studio.resize(width*1.5,height*1.5);
      render(studio,studio.heroFrame,ctx,Math.round(x+(w-width)/2),Math.round(y+(h-height)/2),width,height);
      if (studio.issues.length) throw Error(caption+' '+JSON.stringify(studio.issues));
      checkFraming(studio,{id:'hero'});
      text(caption,x+6,y+h+33,17,'#c2f88b');
    } finally { studio.dispose(); }
  }
  return jpeg();
}
