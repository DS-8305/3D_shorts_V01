import * as T from 'three';
import { createStudio } from '../src/engine/studio.js';
import { zones } from '../src/direction/titles.js';
import { productOptions } from '../src/products/catalog.js';

const canvas=document.createElement('canvas');
const check=(ok,label)=>{ if (!ok) throw Error(label); };
const jpeg=element=>element.toDataURL('image/jpeg',.955);
function inspect(project,quality,run) {
  const studio=createStudio(canvas,project,quality);
  try {
    check(!studio.issues.length,JSON.stringify(studio.issues));
    const value=run(studio);
    const gl=studio.context.renderer.getContext();
    const err=gl.getError();
    check(err===gl.NO_ERROR,'WebGL error '+err+' '+JSON.stringify(project.product));
    return value;
  } finally {
    studio.dispose();
    const {geometries,textures}=studio.context.renderer.info.memory;
    check(!geometries&&!textures,'GPU resources retained '+project.product.id);
  }
}

export function hero(project) {
  return inspect(project,'output',studio=>{
    const {film,profile,camera,product}=studio;
    const pose=studio.drawFrame(studio.heroFrame);
    const {reserved}=zones(profile);
    check(pose.title===1 && !film.titles[0].dedicated,'title coverage');
    check(film.titles[0].brand.productName===project.brand.productName,'wrong product');
    // Check the transformed geometry, not just the proposed shot bounds.
    const box=new T.Box3().setFromObject(product.root,true);
    let margin=Infinity;
    for (const x of [box.min.x,box.max.x]) for (const y of [box.min.y,box.max.y]) for (const z of [box.min.z,box.max.z]) {
      const p=new T.Vector3(x,y,z).project(camera);
      const u=(p.x+1)*.5*profile.width,v=(1-p.y)*.5*profile.height;
      margin=Math.min(margin,u-reserved.x,v-reserved.y,reserved.x+reserved.width-u,reserved.y+reserved.height-v);
      check(p.z>=-1 && p.z<=1,'depth clipping');
    }
    check(margin>=-1,project.product.id+' '+project.output.aspect+' unsafe by '+margin);
    return {jpeg:jpeg(canvas),margin:Math.round(margin*100)/100};
  });
}

function sheet(cols,rows,w=320,h=360) {
  const out=document.createElement('canvas');
  out.width=cols*w; out.height=rows*h;
  const g=out.getContext('2d');
  let index=0;
  return {
    add(source=canvas) {
      g.drawImage(source,index%cols*w,Math.floor(index/cols)*h,w,h);
      index++;
    },
    finish(){
      check(index===cols*rows,'incomplete sheet');
      return jpeg(out);
    },
  };
}
const middle=(cut,phase)=>Math.round(cut.startFrame+phase*(cut.endFrame-1-cut.startFrame));
function view(studio,yaw,el,lift=0) {
  const film=studio.film,frame=studio.heroFrame;
  const cut=film.cuts.at(-1);
  cut.id='test-view';
  cut.opened=true;
  cut.action=lift ? 'inspect' : 'still';
  if (lift) cut.bounds=film.product.active;
  for (const k of cut.keys) Object.assign(k,{yaw,el});
  studio.drawFrame(frame,film,0);
}
function variant(base,options={},background='gradient',aspect='1:1') {
  const p=structuredClone(base);
  p.output.aspect=aspect;
  p.direction.background=background;
  p.product.options={...productOptions(p.product.id),...options};
  return p;
}

export function details(projects) {
  const out={};
  const tab=sheet(2,1,480,480);
  for (const id of ['can','phone']) {
    inspect(variant(projects[id]),'output',studio=>{
      studio.drawFrame(middle(studio.film.cuts[0],.54));
      tab.add();
    });
  }
  out['macro']=tab.finish();
  const turns=sheet(3,1,400,400);
  inspect(variant(projects.phone),'preview',studio=>{
    studio.resize(640,640);
    for (const angle of [0,90,180]) { view(studio,angle,4); turns.add(); }
  });
  out['phone-views']=turns.finish();
  const fills=sheet(3,2,380,380);
  for (const bg of ['black','white']) for (const fill of [0,30,90]) {
    inspect(variant(projects.perfume,{fill},bg),'output',studio=>{
      view(studio,41,9);
      check(Boolean(studio.product.anchors.liquid)===(fill>0),'empty bottle');
      fills.add();
    });
  }
  out['perfume-fill']=fills.finish();
  const finishes=sheet(3,2,380,380);
  for (const d of [52,112]) for (const finish of ['matte','gloss','metal']) {
    inspect(variant(projects.cosmetic,{widthMm:d,depthMm:d,finish}),'preview',studio=>{
      studio.resize(720,720);
      view(studio,-12,16);
      finishes.add();
    });
  }
  out['cosmetic-finish']=finishes.finish();
  const top=sheet(3,1,420,420);
  const cream=variant(projects.cosmetic);
  cream.direction.duration=30;
  // 30s includes an intentional substitute for a parts breakdown.
  const long=createStudio(canvas,cream);
  try {
    long.resize(640,640);
    for (const id of ['intro','feature','hero']) {
      long.drawFrame(middle(long.film.cuts.find(c=>c.id===id),.63));
      top.add();
    }
  } finally { long.dispose(); }
  out['cosmetic-top']=top.finish();
  const spin=sheet(5,2,250,312);
  for (const [d,heightMm] of [[53,166],[66,145]]) {
    const p=variant(projects.can,{widthMm:d,depthMm:d,heightMm},'gradient','4:5');
    inspect(p,'preview',studio=>{
      studio.resize(640,800);
      for (let a=0;a<=360;a+=5) {
        view(studio,a,12);
        if (a%90===0) spin.add();
      }
    });
  }
  out['can-spin']=spin.finish();
  const wet=sheet(3,1,380,380);
  for (const [drops,yaw] of [['off',0],['on',0],['on',180]]) {
    const p=variant(projects.can,{drops});
    p.brand.name='파란 과수원';
    inspect(p,'output',studio=>{
      view(studio,yaw,6);
      check(Boolean(studio.product.anchors.drops)===(drops==='on'),'drops');
      wet.add();
    });
  }
  out['can-drops']=wet.finish();
  const timeline=sheet(5,5,216,384);
  for (const [id,p] of Object.entries(projects)) {
    inspect(p,'preview',studio=>{
      studio.resize(540,960);
      const c=studio.film.cuts[1];
      const frames=[0,middle(c,.15),middle(c,.5),middle(c,.68),299];
      const images=frames.map(frame=>{studio.drawFrame(frame);timeline.add();return jpeg(canvas);});
      for (let i=frames.length-1;i>=0;i--) {
        studio.drawFrame(frames[i]);
        check(jpeg(canvas)===images[i],id+' scrub '+frames[i]);
      }
    });
    inspect(variant(p,{},p.direction.background),'preview',studio=>{
      studio.resize(384,384);
      const icon=sheet(1,1,224,224);
      view(studio,id==='phone'?-150:-11,id==='macbook'?14:8);
      icon.add();
      out['icon-'+id]=icon.finish();
    });
  }
  out.timeline=timeline.finish();
  return out;
}

export async function overview(items) {
  const out=document.createElement('canvas');
  out.width=1340; out.height=5*326;
  const g=out.getContext('2d');
  g.fillStyle='#17191f'; g.fillRect(0,0,out.width,out.height);
  for (const [index,source] of items.entries()) {
    const img=new Image();
    img.src=source;
    await img.decode();
    const col=index%4,h=310,w=h*img.width/img.height;
    g.drawImage(img,[10,575,765,1085][col],Math.floor(index/4)*326+8,w,h);
  }
  return jpeg(out);
}
