import * as T from 'three';
import {createStudio} from '../src/engine/studio.js';
import {sampleEarbuds} from '../src/products/earbuds/actions.js';
import {handAngles} from '../src/products/watch/hands.js';
import {clockText} from '../src/products/smartwatch/face.js';
import {timeSeconds} from '../src/products/shared/strap.js';
import {zones} from '../src/direction/titles.js';

const canvas=document.createElement('canvas');
const jpeg=source=>source.toDataURL('image/jpeg',.96);
const check=(ok,msg)=>{if (!ok) throw new Error(msg);};
const world=obj=>obj.getWorldPosition(new T.Vector3());
const box=obj=>new T.Box3().setFromObject(obj,true);
const mid=(cut,u)=>Math.round(cut.startFrame+u*(cut.endFrame-cut.startFrame-1));

function sheet(cols,rows,w,h) {
  const page=document.createElement('canvas');
  page.width=cols*w;page.height=rows*h;
  const g=page.getContext('2d');
  let i=0;
  g.imageSmoothingQuality='high';
  return {
    add() { g.drawImage(canvas,i%cols*w,Math.floor(i/cols)*h,w,h);i++; },
    finish() {check(i===cols*rows,'incomplete sheet');return jpeg(page);},
  };
}

function inspect(p,fn,resources,quality='preview') {
  const studio=createStudio(canvas,p,quality);
  const id=p.product.id;
  const {renderer}=studio.context;
  try {
    check(!studio.issues.length,id+' '+JSON.stringify(studio.issues));
    if (quality==='preview') studio.resize(810,810);
    fn(studio);
    const gl=renderer.getContext();
    check(gl.getError()===gl.NO_ERROR,'WebGL '+id);
  } finally {
    const before={...renderer.info.memory};
    studio.dispose();
    const after={...renderer.info.memory};
    check(!after.geometries&&!after.textures,id+' retained '+JSON.stringify(after));
    resources?.push({id,before,...after});
  }
}

// At rest check every transformed vertex against the rounded charging well.
// The first leg of the motion is vertical until the stem clears its lip.
function wellClearance(anchors,o) {
  const w=o.widthMm/10,d=o.depthMm/10,h=o.heightMm/10;
  const r=.112*d;
  const point=new T.Vector3();
  let minimum=Infinity;
  for (const [node,side] of [[anchors.left,-1],[anchors.right,1]]) {
    node.traverse(obj=>{
      if (!obj.isMesh) return;
      const pos=obj.geometry.attributes.position;
      for (let i=0;i<pos.count;i++) {
        point.fromBufferAttribute(pos,i).applyMatrix4(obj.matrixWorld);
        const x=Math.abs(point.x-side*.207*w)-(.194*w-r);
        const z=Math.abs(point.z-.02*d)-(.2965*d-r);
        const dist=Math.min(Math.max(x,z),0)+Math.hypot(Math.max(x,0),Math.max(z,0))-r;
        minimum=Math.min(minimum,-dist-.042,point.y-.082*h);
      }
    });
  }
  check(minimum>0,'charging well '+minimum);
  return minimum;
}

function timeline(studio,p,target) {
  const {film,product}=studio;
  const action=film.cuts.find(c=>c.id==='action');
  const frames=[0,mid(action,.12),mid(action,.38),mid(action,.58),mid(action,.88),film.profile.frameCount-1];
  const id=p.product.id;
  const checkPose=frame=>{
    const sample=studio.drawFrame(frame);
    const a=product.anchors,o=p.product.options;
    if (id==='watch') {
      const expected=handAngles(timeSeconds(o.startTime),sample.t,o.movement);
      for (const name of Object.keys(expected)) check(Math.abs(expected[name]+a[name].rotation.z*180/Math.PI)<1e-6,name);
    }
    if (id==='smartwatch') check(a.face.userData.time===clockText(o.startTime,sample.t),'clock');
    if (id==='earbuds') {
      check(a.pivot.position.distanceTo(a.hinge.position)<1e-7,'hinge drift');
      check(a.left.position.x<0 && a.right.position.x>0,'mirroring');
    }
    return jpeg(canvas);
  };
  const before=frames.map(f=>{const bytes=checkPose(f);target.add();return bytes;});
  for (const i of [5,3,1,4,2,0]) check(checkPose(frames[i])===before[i],id+' seek '+frames[i]);
}

function hero(studio) {
  const {profile,film,product,camera}=studio;
  studio.drawFrame(studio.heroFrame);
  check(!film.titles[0].dedicated,'title replaced product');
  const {reserved:b}=zones(profile);
  const bounds=box(product.root);
  let margin=Infinity;
  for (const x of [bounds.min.x,bounds.max.x]) for (const y of [bounds.min.y,bounds.max.y])
    for (const z of [bounds.min.z,bounds.max.z]) {
      const v=new T.Vector3(x,y,z).project(camera);
      const u=(v.x+1)*profile.width/2,w=(1-v.y)*profile.height/2;
      margin=Math.min(margin,u-b.x,w-b.y,b.x+b.width-u,b.y+b.height-w);
      check(Math.abs(v.z)<1,'depth clipping');
    }
  check(margin>=-1,'clipping '+margin);
  return Math.round(margin*100)/100;
}

export function run(projects) {
  const resources=[],images={},hinge=[],margins={},joints=[];
  const variant=(id,options={},aspect='1:1')=>{
    const p=structuredClone(projects[id]);
    Object.assign(p.product.options,options);
    p.output.aspect=aspect;
    return p;
  };
  for (let cycle=0;cycle<2;cycle++) for (const p of Object.values(projects)) {
    inspect(p,studio=>{
      studio.drawFrame(0);
      studio.drawFrame(130);
      studio.drawFrame(299);
    },resources);
  }
  const tall=sheet(6,3,195,347),wide=sheet(2,3,480,270);
  for (const id of ['smartwatch','earbuds','watch']) {
    const p=projects[id];
    inspect(p,studio=>timeline(studio,p,tall));
    for (const aspect of ['9:16','16:9']) {
      const wideOptions={earbuds:{caseMode:'return'},smartwatch:{face:'digits'},watch:{movement:'tick'}};
      const q=variant(id,aspect==='16:9'?wideOptions[id]:{},aspect);
      inspect(q,studio=>{
        margins[id+'-'+aspect]=hero(studio);
        images[id+'-'+aspect.replace(':','x')]=jpeg(canvas);
        if (aspect==='16:9') {
          const c=studio.film.cuts.find(c=>c.id==='action');
          studio.drawFrame(mid(c,.52));wide.add();
          studio.drawFrame(299);wide.add();
        }
      },null,'output');
    }
    inspect(variant(id),studio=>{
      const icon=sheet(1,1,224,224),cut=studio.film.cuts.find(c=>c.id==='action');
      studio.drawFrame(mid(cut,.89));
      icon.add(); images['icon-'+id]=icon.finish();
    });
  }
  images['wearable-frames']=tall.finish();
  images['wearable-wide']=wide.finish();
  const bands=sheet(3,2,390,390);
  for (const bandMm of [130,220]) for (const [id,opts] of [
    ['smartwatch',{face:bandMm===130?'rings':'digits'}],['watch',{band:'metal'}],['watch',{band:'leather'}],
  ]) {
    inspect(variant(id,{...opts,bandMm}),studio=>{
      const {product,film}=studio,cut=film.cuts.find(c=>c.id==='action');
      const crown=product.anchors.crown;
      const origin=world(crown);
      for (const u of [0,.25,.5,.75,1,0]) {
        studio.drawFrame(mid(cut,u));
        check(world(crown).distanceTo(origin)<1e-6,'crown axis');
      }
      const minY=box(product.root).min.y;
      check(Math.abs(minY)<.00001,'floor '+id+' '+minY);
      joints.push({id,bandMm,...opts,minY:Number(minY.toFixed(5)),crown:origin.toArray()});
      const orbit=film.cuts.find(c=>c.id==='action');
      for (const k of orbit.keys) k.yaw=bandMm===130?23:54;
      studio.drawFrame(mid(cut,.92));bands.add();
    });
  }
  images['wearable-bands']=bands.finish();
  const pair=sheet(4,2,340,340);
  const clearance=[];
  for (const openingDeg of [96,116]) {
    const p=variant('earbuds',{openingDeg,caseMode:'return',leftColor:'#a8d8fb',rightColor:'#ffcba7'});
    inspect(p,studio=>{
      const a=studio.product.anchors;
      const c=studio.film.cuts[1];
      for (let i=0;i<=20;i++) {
        studio.product.apply({cover:i/20});
        const top=box(a.pivot),buds=box(a.left).union(box(a.right));
        const gap=Math.max(top.min.y-buds.max.y,buds.min.z-top.max.z);
        check(gap>=0,'collision '+openingDeg+' '+i+' '+gap);
        hinge[i]=Math.min(hinge[i]??Infinity,Number(gap.toFixed(5)));
        check(world(a.hinge).distanceTo(world(a.pivot))<1e-6,'pivot');
      }
      const seat=world(a.left);
      const well=wellClearance(a,p.product.options);
      let minGap=Infinity;
      for (let i=0;i<=100;i++) {
        const state=sampleEarbuds(i/100,'return');
        studio.product.apply(state);
        const cover=box(a.pivot),l=box(a.left),r=box(a.right);
        const gap=Math.max(cover.min.y-Math.max(l.max.y,r.max.y),Math.min(l.min.z,r.min.z)-cover.max.z);
        minGap=Math.min(minGap,gap,r.min.x-l.max.x);
        if (state.left>.58) check(l.min.y>seat.y+p.product.options.heightMm*.02,'left stem');
        if (state.right>.58) check(r.min.y>seat.y+p.product.options.heightMm*.02,'right stem');
      }
      check(minGap>=0,'unit collision '+minGap);
      clearance.push({openingDeg,well,minimum:minGap,poses:101});
      for (const t of [.92,.31,.56,.08,.72,.37,1]) studio.product.apply(sampleEarbuds(t,'return'));
      check(world(a.left).distanceTo(seat)<1e-6 && a.pivot.rotation.x===0,'seat');
      for (const k of c.keys) { k.yaw=openingDeg===96?0:-33;k.el=openingDeg===96?17:27; }
      for (const u of [.175,.38,.54,.955]) {studio.drawFrame(mid(c,u));pair.add();}
    });
  }
  images['earbuds-motion']=pair.finish();
  const dials=sheet(3,2,390,390);
  for (const id of ['smartwatch','watch']) for (const [i,t] of ['03:00:00','03:30:00','23:59:59'].entries()) {
    const p=variant(id,{startTime:t,...(id==='watch'?{movement:'tick'}:{face:i===1?'digits':'rings'})});
    p.direction.duration=20;
    inspect(p,studio=>{
      const c=studio.film.cuts.find(c=>c.id==='feature');
      // Show the exact requested times by sampling the same camera at t=0.
      const original=studio.product.apply;
      studio.product.apply=s=>original({...s,t:i===2?1:0});
      for (const k of c.keys) {k.yaw=i===1?22:0;k.el=5;}
      studio.drawFrame(mid(c,.37));dials.add();
    });
  }
  images['wearable-dials']=dials.finish();
  return {resources,images,hinge,margins,joints,clearance};
}
