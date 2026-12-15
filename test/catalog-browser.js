import * as T from 'three';
import {createStudio} from '../src/engine/studio.js';
import {compileFilm} from '../src/direction/compile.js';
import {zones} from '../src/direction/titles.js';
import {aspects} from '../src/project/profile.js';

const canvas=document.createElement('canvas');
const check=(ok,msg)=>{if(!ok) throw Error(msg);};
const jpeg=c=>c.toDataURL('image/jpeg',.935);
const mid=(c,t=.5)=>c.startFrame+Math.round((c.endFrame-c.startFrame-1)*t);
const box=o=>new T.Box3().setFromObject(o,true);
function grid(cols,rows,w,h=w) {
  const c=document.createElement('canvas');
  c.width=cols*w; c.height=rows*h;
  let i=0;
  return {add(){c.getContext('2d').drawImage(canvas,i%cols*w,Math.floor(i/cols)*h,w,h); i++;},finish(){
    check(i===cols*rows,'missing panel'); return jpeg(c);
  }};
}
function render(p,fn,output=false) {
  const s=createStudio(canvas,p,output?'output':'preview');
  const {renderer}=s.context;
  try {
    check(!s.issues.length,JSON.stringify(s.issues));
    if (!output) s.resize(950,950);
    fn(s);
    const gl=renderer.getContext();
    check(gl.getError()===gl.NO_ERROR,p.product.id+' WebGL');
  } finally {
    s.dispose();
    const {textures,geometries}=renderer.info.memory;
    check(!geometries&&!textures,'resources retained');
  }
}
function variant(p,options={},aspect='1:1',duration=5) {
  const copy=structuredClone(p);
  Object.assign(copy.product.options,options);
  copy.output.aspect=aspect;
  copy.direction.duration=duration;
  return copy;
}
function aim(s,id,yaw,el,t=.5,zoom=1) {
  const c=s.film.cuts.find(c=>c.id===id);
  const keys=c.keys;
  c.keys=keys.map(k=>({...k,yaw,el,zoom,roll:0}));
  try {return s.drawFrame(mid(c,t),s.film,0);}
  finally {c.keys=keys;}
}

function sneakerViews(p,save) {
  const proof=grid(3,4,366);
  for (const [lengthMm,heightMm] of [[230,95],[310,135]]) {
    const q=variant(p,{pairs:'single',lengthMm,heightMm});
    render(q,s=>{
      for (const [yaw,el] of [[-18,82],[-18,6],[-18,-75],[72,14],[-108,18],[162,26]]) {
        aim(s,'action',yaw,el,1,1.16);proof.add();
      }
    });
  }
  save('sneaker-views',proof.finish());
  const macro=grid(3,2,384);
  render(variant(p,{pairs:'single'},'1:1',30),s=>{
    for (const id of ['intro','detail','parts','feature','brand','orbit']) {
      const cut=s.film.cuts.find(c=>c.id===id);
      s.drawFrame(mid(cut,.62)); macro.add();
    }
  });
  save('sneaker-detail',macro.finish());
}

function carViews(p,save) {
  const shape=grid(3,3,304,380);
  for (const [lengthMm,widthMm,heightMm] of [[4100,1750,1300],[4560,1910,1390],[4900,2110,1550]]) {
    const q=variant(p,{lengthMm,widthMm,heightMm,drive:'park'},'4:5');
    render(q,s=>{
      for (const yaw of [90,0,-90]) {
        aim(s,'action',yaw,9,1,1.05);
        for (const {spinning} of s.product.anchors.wheels) {
          check(Math.abs(box(spinning).min.y)<.001,'wheel height');
          check(spinning.rotation.z===0,'parked spin');
        }
        shape.add();
      }
    });
  }
  save('car-views',shape.finish());
  const trim=grid(3,2,384);
  for (const bg of ['black','white']) {
    const q=variant(p,{drive:'park'},'1:1',15);
    q.direction.background=bg;
    render(q,s=>{
      s.drawFrame(0);trim.add();
      s.drawFrame(mid(s.film.cuts[1]));trim.add();
      aim(s,'action',-37,19,.9,1.06);trim.add();
    });
  }
  save('car-detail',trim.finish());
  const sweep=grid(3,2,398,224);
  for (const bg of ['black','white']) {
    const q=variant(p,{drive:'park'},'16:9',15);
    q.direction.background=bg;
    render(q,s=>{
      const samples=[.01,.44,.91].map(t=>{
        aim(s,'action',31,12,t,1.04);sweep.add();
        return jpeg(canvas);
      });
      check(new Set(samples).size===3,'lamp and reflection');
    });
  }
  save('car-light',sweep.finish());
}

function extents(s,root=s.product.root) {
  const mvp=new T.Matrix4().multiplyMatrices(s.camera.projectionMatrix,s.camera.matrixWorldInverse);
  const {width:w,height:h}=s.profile;
  const screen=new T.Box2(),v=new T.Vector3();
  root.traverseVisible(node=>{
    if (!node.isMesh) return;
    const m=new T.Matrix4().multiplyMatrices(mvp,node.matrixWorld);
    const pos=node.geometry.attributes.position;
    for (let i=0;i<pos.count;i++) {
      v.fromBufferAttribute(pos,i).applyMatrix4(m);
      check(Math.abs(v.z)<1,'depth');
      screen.expandByPoint({x:(1+v.x)*.5*w,y:(1-v.y)*.5*h});
    }
  });
  return screen;
}
function margin(s) {
  const q=extents(s),b=zones(s.profile).reserved;
  const d=Math.min(q.min.x-b.x,q.min.y-b.y,b.x+b.width-q.max.x,b.y+b.height-q.max.y);
  check(d>=0,s.context.project.product.id+' '+s.profile.aspect+' margin '+d);
  return Math.round(100*d)/100;
}

function testFrames(p,save) {
  const {id}=p.product;
  const edited=grid(2,1,288,512);
  for (const aspect of aspects) {
    const q=variant(p,{},aspect);
    render(q,s=>{
      const film=s.film;
      const hero=film.cuts.at(-1);
      check(!film.titles[0].dedicated,'dedicated title');
      const first=s.drawFrame(s.heroFrame);
      const data=jpeg(canvas),pad=margin(s);
      if (aspect==='9:16') edited.add();
      const manual=structuredClone(q);
      const yaw=first.yaw+(id==='sneaker'?6:14);
      manual.direction.overrides=[0,hero.endFrame-hero.startFrame-1].map(frame=>({cutId:'hero',frame,yaw,zoom:.97}));
      const other=compileFilm(manual);
      check(!other.issues.length && other.cuts.at(-1).locked,'key');
      const next=s.drawFrame(s.heroFrame,other);
      const changed=data!==jpeg(canvas) && Math.abs(next.yaw-yaw)<.001;
      const customMargin=margin(s);
      if (aspect==='9:16') edited.add();
      s.drawFrame(0);
      s.drawFrame(s.heroFrame);
      const seek=data===jpeg(canvas);
      check(changed && seek,id+' '+aspect+' seek='+seek+' change='+changed);
      const row={aspect,margin:pad,customMargin,changed,seek,frame:s.heroFrame,autoYaw:first.yaw,manualYaw:yaw};
      if (id==='sneaker') {
        const [left,right]=s.product.anchors.shoes;
        row.pairGap=Number((extents(s,right).min.x-extents(s,left).max.x).toFixed(2));
        check(row.pairGap>0,'pair gap '+row.pairGap);
      }
      save(id+'-'+aspect.replace(':','x'),data,row);
    },true);
  }
  save('edit-'+id,edited.finish());
}

function carFit(p) {
  const checks=[];
  for (const [aspect,duration] of [['9:16',5],['16:9',15]]) {
    const q=variant(p,{},aspect,duration);
    if (duration===15) q.output.fps=30;
    render(q,s=>{
      let pad=Infinity;
      for (const c of s.film.cuts.filter(c=>!c.detail)) for (const f of [0,.25,.5,.75,1]) {
        const frame=mid(c,f),a=s.drawFrame(frame),image=jpeg(canvas);
        const bounds=extents(s);
        const {width:w,height:h}=s.profile;
        pad=Math.min(pad,bounds.min.x,bounds.min.y,w-bounds.max.x,h-bounds.max.y);
        const wheels=s.product.anchors.wheels.map(z=>z.spinning.rotation.z);
        s.drawFrame(0);
        const b=s.drawFrame(frame);
        check(s.product.anchors.wheels.every((z,i)=>z.spinning.rotation.z===wheels[i]),'wheel seek');
        check(a.lamps===b.lamps && a.travel===b.travel && image===jpeg(canvas),'car seek');
      }
      check(pad>0,'bumper '+pad);
      checks.push({ratio:aspect,duration,margin:Number(pad.toFixed(2))});
    });
  }
  return checks;
}

export function inspect(p) {
  const id=p.product.id,records=[];
  const save=(name,data,metrics)=>records.push({name,data,...metrics});
  const reel=grid(3,2,365);
  render(variant(p),s=>{
    for (const f of [0,69,96,120,148,299]) {s.drawFrame(f);reel.add();}
    const icon=grid(1,1,224);
    s.drawFrame(mid(s.film.cuts.find(c=>c.id==='action'),.88));
    icon.add();save('icon-'+id,icon.finish());
  });
  save(id+'-motion',reel.finish());
  if (id==='sneaker') sneakerViews(p,save);
  if (id==='car') carViews(p,save);
  testFrames(p,save);
  if (id==='car') records.find(r=>r.name==='car-motion').fullShots=carFit(p);
  return records;
}
