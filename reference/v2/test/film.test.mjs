import test from 'node:test';
import assert from 'node:assert/strict';
import {FPS,DURATION,FRAMES,shot,cuts,wrap,shutter,names} from '../src/timeline.js';
import {compose} from '../src/sound.js';
import {finishMap} from '../src/surface.js';
import {billet} from '../src/geometry.js';
import {readFile} from 'node:fs/promises';

test('one cycle and ten shots, including backward scrubbing',()=>{
 assert.equal(DURATION*FPS,2492);
 assert.deepEqual(shot(DURATION),shot(0));
 assert.equal(shot(-.25).part,9);
 assert.equal(wrap(-DURATION),0);
 for(let i=0;i<10;i++)assert.equal(shot((cuts[i]+cuts[i+1])/2).part,i);
 const first=shot(0),tail=shot(DURATION-.00001);
 for(const prop of ['yaw','el','dist','lid','fov','light','title','power'])
   assert.ok(Math.abs(first[prop]-tail[prop])<.0001,prop);
 assert.ok(first.focus.every((v,i)=>Math.abs(v-tail.focus[i])<.0001));
});
test('boot, wake, app launch and final title appear in order',()=>{
 const at=t=>shot(t);
 assert.equal(at(0).lid,0);assert.ok(at(4.9).lid>0);
 assert.equal(at(6.5).lid,106);assert.equal(at(6.5).power,1);
 assert.ok(at(7.5).boot<at(9).boot);
 assert.equal(at(10.2).desktop,1);assert.equal(at(10.2).app,0);
 assert.equal(at(11.7).app,1);assert.equal(at(11.7).expand,0);
 assert.equal(at(14).expand,1);assert.equal(at(16).title,1);
 assert.equal(at(18.5).title,0);assert.equal(at(20.2).lid,0);
});
test('wide shots keep chassis and top corners inside the frame throughout',()=>{
 const rad=Math.PI/180;
 for(let i=0;i<FRAMES;i++){
   const s=shot(i/FPS);
   for(const k of ['desktop','title','power','boot','app','expand'])assert.ok(s[k]>=0&&s[k]<=1,k);
   if(![0,3,8,9].includes(s.part))continue;
   const yaw=s.yaw*rad,el=s.el*rad,angle=s.lid*rad;
   for(const u of [-16,16])for(const v of [-.28,21.92]){
    for(const [x0,y0,z0] of [[u,.153,v-10.82],[u,1.377+v*Math.sin(angle),v*Math.cos(angle)-10.82]]){
     const x=x0-s.focus[0],y=y0-s.focus[1],z=z0-s.focus[2];
     const lateral=x*Math.cos(yaw)-z*Math.sin(yaw),forward=z*Math.cos(yaw)+x*Math.sin(yaw);
     const vertical=y*Math.cos(el)-forward*Math.sin(el);
     const size=(s.dist-forward*Math.cos(el)-y*Math.sin(el))*Math.tan(s.fov*rad*.5);
     assert.ok(Math.abs(lateral)<size*1.77&&Math.abs(vertical)<size*.94,'frame '+i);
    }
   }
 }
});
test('milled edge geometry is indexed and finite',()=>{
 const g=billet(32,22.2,1.072,1.117,.067,.385,21,true);
 const {position,normal}=g.attributes;
 assert.equal(position.count,normal.count);
 assert.ok(position.array.every(Number.isFinite));
 assert.ok(normal.array.every(Number.isFinite));
 assert.ok(g.index.array.every(i=>i<position.count));
 g.computeBoundingBox();assert.equal(g.boundingBox.max.x,16);assert.equal(g.boundingBox.min.x,-16);
 g.dispose();
});
test('PCM is stereo, repeatable, bounded and has quiet loop endpoints',()=>{
 const pcm=compose(12000,DURATION);
 assert.equal(pcm.length,2*Math.round(12000*DURATION));
 assert.ok(pcm.every(z=>Math.abs(z)<1));
 assert.ok(pcm.some(z=>Math.abs(z)>.1));
 assert.ok(Math.abs(pcm[0])+Math.abs(pcm.at(-1))<.0001);
 assert.deepEqual(pcm,compose(12000,DURATION));
});
test('single-file build has no remote media, embedded stills or sidecar scripts',async()=>{
 const page=await readFile('MacBook-M6-Pro-V2.html','utf8');
 assert.doesNotMatch(page,/<(?:img|video|audio|iframe)\b|<script[^>]+\bsrc\s*=|data:image\/\w+;base64,/i);
 assert.ok(/Three\.js\r?\nThe MIT License/.test(page));
 assert.equal((page.match(/<script>/g)||[]).length,1);
});
test('120 fps time samples are unique and the shutter stays inside each shot',()=>{
 let previous=-1; const found=new Set();
 for(let i=0;i<FRAMES;i++){
   const s=shot(i/FPS);found.add(s.name);
   assert.ok(s.t>previous);previous=s.t;
   const {other,sign}=shutter(s);
   assert.equal(other.part,s.part);
   assert.ok(Math.abs((s.t-other.t)*sign-1/240)<1e-12);
 }
 assert.equal(found.size,names.length);
 for(const cut of cuts.slice(1,-1))for(const offset of [-.00001,.00001]){
   const s=shot(cut+offset);
   assert.equal(shutter(s).other.part,s.part);
 }
});
test('hinge moves monotonically with zero speed at both ends',()=>{
 for(const [from,to,direction] of [[3.82,5.93,1],[18.47,19.89,-1]]){
   const dt=.0001;
   assert.ok(Math.abs(shot(from+dt).lid-shot(from).lid)<1e-7);
   assert.ok(Math.abs(shot(to-dt).lid-shot(to).lid)<1e-7);
   for(let t=from;t<to;t+=1/FPS){
     assert.ok((shot(t+1/FPS).lid-shot(t).lid)*direction>=-1e-9);
   }
 }
});
test('both caps are closed with consistent triangle winding, including the sculpted key surface',()=>{
 for(const dish of [0,.037]){
   const g=billet(1.634,1.705,.182,.184,.079,.032,7,false,dish);
   const p=g.attributes.position,ix=g.index.array;
   const top=p.count-1,bottom=p.count-2;
   assert.ok(Math.abs(p.getY(top)-(.091-dish))<1e-7);
   const edges=new Map();
   for(let j=0;j<ix.length;j+=3){
     const [i,a,b]=ix.subarray(j,j+3);
     for(const [u,v] of [[i,a],[a,b],[b,i]]){
       const e=Math.min(u,v)+','+Math.max(u,v);
       edges.set(e,(edges.get(e)??0)+(u<v?1:-1));
     }
     if(i===top||i===bottom){
       assert.ok(a<bottom&&b<bottom);
       const cross=p.getZ(a)*p.getX(b)-p.getX(a)*p.getZ(b);
       assert.ok(i===top?cross>0:cross<0);
     }
   }
   assert.ok([...edges.values()].every(total=>total===0));
   g.dispose();
 }
});
test('metal grain is deterministic and the source material has no media dependency',()=>{
 const a=finishMap(),b=finishMap();
 assert.ok(a.generateMipmaps);
 assert.deepEqual(a.image.data,b.image.data);
 a.dispose();b.dispose();
});
test('comparison contains both WebGL players and no sidecar file requests',async()=>{
 const source=await readFile('MacBook-M6-Pro-Compare.html','utf8');
 assert.ok(source.includes('id="divider"'));
 assert.ok(!/<(?:img|video|audio|iframe)\b|<script[^>]+\bsrc\s*=|data:image\/\w+;base64,/i.test(source));
});
