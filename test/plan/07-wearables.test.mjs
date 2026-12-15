import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {productOptions,describeOptions} from '../../src/products/catalog.js';
import {parseProject} from '../../src/project/schema.js';
import {encodeProject,decodeProject} from '../../src/project/codec.js';
import {compileFilm} from '../../src/direction/compile.js';
import {sampleFilm} from '../../src/direction/sample.js';
import {makeStoryboard} from '../../src/direction/storyboard.js';
import {soundEvents} from '../../src/audio/events.js';
import {aspects,durations,rates,sizes} from '../../src/project/profile.js';
import {switchProduct} from '../../src/editor/options.js';

const read=file=>JSON.parse(readFileSync(file,'utf8'));
const fixture=id=>read('fixtures/projects/'+id+'.json');
const near=(a,b,tol=1e-5)=>assert.ok(Math.abs(a-b)<=tol,a+' vs '+b);
const ids=['smartwatch','earbuds','watch'];
const samples=Array.from({length:21},(_,i)=>i/20);

test('S061 스마트워치 본체와 스트랩',async()=>{
  const {strapPath,section}=await import('../../src/products/shared/strap.js');
  for (const bandMm of [130,220]) for (const depthMm of [8,16]) {
    const o={...productOptions('smartwatch'),bandMm,depthMm};
    const path=strapPath(o);
    for (const side of [-1,1]) {
      const a=section(path,side,0),b=section(path,side,path.length);
      near(a.y,path.center+side*path.lug);
      near(a.z,path.radius);
      near(b.y,path.center);
      near(b.z,-path.radius);
      for (const u of samples) assert.ok(section(path,side,u*path.length).y>=path.thickness/2-1e-6);
    }
    near(path.length,bandMm/20);
  }
});

test('S062 스마트워치 문자판과 화면 전환',async t=>{
  const {clockText}=await import('../../src/products/smartwatch/face.js');
  const film=compileFilm(fixture('smartwatch'));
  const c=film.cuts.find(c=>c.action==='illuminate');
  assert.ok(c);
  t.mock.method(Date,'now',()=>0);
  const times=[0,.5,1,2.7,5].map(t=>clockText('23:59:59',t));
  assert.deepEqual(times,['23:59:59','23:59:59','00:00:00','00:00:01','00:00:04']);
  Date.now.mock.mockImplementation(()=>1700000000000);
  assert.deepEqual([5,2.7,1,.5,0].map(t=>clockText('23:59:59',t)),times.reverse());
  const [dark,mid,lit]=[c.startFrame,Math.floor((c.endFrame+c.startFrame)/2),film.heroFrame].map(f=>sampleFilm(film,f));
  assert.ok(dark.glow<mid.glow && mid.glow<lit.glow && lit.glow===1);
  assert.ok(Math.abs(mid.crown)>0 && dark.crown===0);
});

test('S063 이어버드 좌우 형상',async()=>{
  const {buildBud}=await import('../../src/products/earbuds/bud.js');
  const pair=[-1,1].map(side=>buildBud(side,color=>new T.MeshBasicMaterial({color}),'#cad4df',new T.MeshBasicMaterial()));
  const [l,r]=pair;
  assert.equal(l.mark.name,'L');
  assert.equal(r.mark.name,'R');
  near(l.tip.position.x,-r.tip.position.x);
  assert.ok(l.tip.position.x>0);
  l.housing.material.color.set('#ffaa00');
  assert.equal(r.housing.material.color.getHexString(),'cad4df');
  for (const b of pair) {
    b.root.updateMatrixWorld(true);
    b.root.traverse(n=>{
      if (!n.isMesh) return;
      assert.ok(n.matrixWorld.determinant()>0);
      assert.ok(n.geometry.attributes.normal.array.every(Number.isFinite));
    });
  }
});

test('S064 충전 케이스와 덮개 궤적',async()=>{
  const {caseSize,poseCase}=await import('../../src/products/earbuds/hinge.js');
  for (const openingDeg of [96,116]) for (const heightMm of [32,46]) {
    const shape=caseSize({...productOptions('earbuds'),openingDeg,heightMm});
    for (const phase of samples) {
      const p=poseCase(shape,phase);
      near(p.angle,-openingDeg*phase*Math.PI/180);
      near(p.pivot[1],shape.seam);
      near(p.pivot[2],-shape.d/2);
      assert.ok(shape.seatY+shape.budHeight<shape.seam);
      for (const y of [0,shape.h-shape.seam]) for (const z of samples) {
        const v=new T.Vector3(0,y,z*shape.d).applyAxisAngle(new T.Vector3(1,0,0),p.angle);
        assert.ok(v.y>=-1e-6 || v.z<0);
      }
    }
  }
});

test('S065 이어버드 순차 공개 연출',async()=>{
  const {sampleEarbuds}=await import('../../src/products/earbuds/actions.js');
  for (const mode of ['show','return']) {
    const play=t=>sampleEarbuds(t,mode);
    const forward=Array.from({length:201},(_,i)=>play(i/200));
    const reverse=Array.from({length:201},(_,i)=>play((200-i)/200));
    assert.deepEqual(forward,reverse.reverse());
    assert.ok(forward.findIndex(s=>s.left>0)<forward.findIndex(s=>s.right>0));
    assert.ok(forward.some(s=>s.left===1&&s.right===1));
    assert.ok(forward.every(s=>s.cover===1 || (!s.left&&!s.right)));
    if (mode==='return') assert.deepEqual(play(1),play(0));
    const p=fixture('earbuds');
    p.product.options.caseMode=mode;
    const film=compileFilm(p);
    const events=soundEvents(film).filter(e=>!['cut','title'].includes(e.type));
    assert.deepEqual(events.map(e=>e.type),mode==='return'
      ? ['unseal','leftBud','rightBud','dockRight','dockLeft','seal'] : ['unseal','leftBud','rightBud']);
    assert.ok(events.every((e,i)=>!i||e.frame>events[i-1].frame));
    assert.equal(sampleFilm(film,film.heroFrame).cover,mode==='return'?0:1);
  }
});

test('S066 아날로그 시계 케이스와 눈금',async()=>{
  const {dialMarks}=await import('../../src/products/watch/dial.js');
  const marks=dialMarks(2);
  assert.equal(marks.length,60);
  assert.equal(marks.filter(m=>m.hour).length,12);
  marks.forEach(({x,y,angle,hour},i)=>{
    near(Math.hypot(x,y),2);
    near(angle,i*Math.PI/30);
    assert.equal(hour,i%5===0);
  });
  near(marks[0].y,2); near(marks[30].y,-2);
  near(marks[15].x,2); near(marks[45].x,-2);
});

test('S067 아날로그 시침·분침·초침',async()=>{
  const {handAngles,handPlanes}=await import('../../src/products/watch/hands.js');
  near(handAngles(10800,0).hour,90);
  near(handAngles(12600,0).hour,105);
  near(handAngles(43199,1).hour,0);
  near(handAngles(43199,1.25).second,1.5);
  near(handAngles(43199,.5,'tick').second,354);
  near(handAngles(0,.5).second,3);
  assert.equal(new Set(Object.values(handPlanes)).size,3);
  const at=t=>handAngles(43199,t);
  assert.deepEqual([0,.5,1,3].map(at),[3,1,.5,0].map(at).reverse());
});

test('S068 금속 링크와 가죽 밴드',async()=>{
  const {strapPath,section,linkFrames}=await import('../../src/products/shared/strap.js');
  for (const bandMm of [130,165,220]) {
    const o={...productOptions('watch'),bandMm};
    const path=strapPath(o);
    assert.deepEqual(path,strapPath({...o,band:'leather'}));
    for (const side of [1,-1]) {
      const links=linkFrames(path,side);
      assert.ok(links.length>9);
      for (let i=1;i<links.length;i++) {
        assert.ok(Math.abs(links[i].angle-links[i-1].angle)<.6);
        const a=links[i].from,b=links[i-1].to;
        near(a.y,b.y); near(a.z,b.z);
      }
      assert.deepEqual(links[0].from,section(path,side,0));
    }
  }
});

test('S069 세 제품 옵션과 추천 컷 등록',async()=>{
  const {wearableDefaults}=await import('../../src/presets/wearables.js');
  let p=fixture('can');
  for (const id of ids) {
    p=switchProduct(p,id);
    const keys=describeOptions(id).map(o=>o.key);
    assert.equal(keys.includes('movement'),id==='watch');
    assert.equal(keys.includes('caseMode'),id==='earbuds');
    assert.equal(keys.includes('face'),id==='smartwatch');
    assert.deepEqual(decodeProject(encodeProject(p)),p);
    const invalid=structuredClone(p);
    invalid.product.options[id==='earbuds'?'movement':'caseMode']='bad';
    assert.ok(parseProject(invalid).some(i=>i.path.startsWith('product.options.') && i.hint));
    const preset=wearableDefaults(id);
    for (const size of sizes) for (const aspect of aspects) for (const fps of rates) for (const duration of durations) {
      const film=compileFilm({...p,output:{...p.output,fps,aspect,size},direction:{...p.direction,duration}});
      assert.deepEqual(film.issues,[]);
      assert.equal(film.cuts[0].target.label,preset.intro);
      assert.equal(film.cuts.find(c=>c.id==='action').action,preset.action);
      for (const row of makeStoryboard(film,film.profile)) {
        assert.ok(row.actionLabel);
        for (const index of row.frames) {
          const pose=sampleFilm(film,index);
          assert.ok(pose.focus.every(Number.isFinite) && pose.dist>3.6 && pose.dist<320);
        }
      }
    }
  }
  const bad=fixture('watch');
  bad.product.options.startTime='25:07:00';
  assert.ok(parseProject(bad).some(i=>i.path.endsWith('startTime')));
});

test('S070 누적 여덟 제품 동작 검수',async()=>{
  const {checkArticulation}=await import('../flows/eight-products.mjs');
  const report=read('evidence/products/eight.json');
  assert.deepEqual(checkArticulation(ids,[0,90,150,299]),report.motion);
  assert.equal(new Set(report.resources.map(r=>r.id)).size,8);
  assert.ok(report.resources.every(r=>!r.textures && !r.geometries));
  assert.equal(report.resources.length,16);
  assert.equal(report.hinge.length,21);
  assert.equal(report.clearance.length,2);
  assert.ok(report.clearance.every(c=>c.minimum>=0 && c.well>0 && c.poses===101));
  assert.equal(report.joints.length,6);
  assert.ok(report.joints.every(c=>Math.abs(c.minY)<.00001));
  assert.ok(Object.values(report.margins).every(v=>v>0));
  assert.equal(report.movies.length,7);
  assert.ok(report.hinge.every(gap=>gap>=0));
  for (const id of ids) for (const aspect of ['9:16','16:9']) {
    const movie=report.movies.find(m=>m.id===id&&m.aspect===aspect&&m.fps===60);
    assert.ok(movie && movie.frames===300 && movie.videoSeconds===5);
  }
  const demo=report.movies.find(m=>m.fps===120);
  assert.ok(demo && demo.frames===2400 && demo.videoSeconds===20);
  for (const item of [...report.movies,...report.images]) {
    const bytes=readFileSync('evidence/products/'+item.file);
    assert.equal(createHash('sha256').update(bytes).digest('hex'),item.sha256);
    if (item.fps) {
      assert.ok(item.ok && item.audioSeconds===item.videoSeconds && item.timestamps===item.frames);
      assert.ok(item.comparisons.length>=5 && item.comparisons.every(c=>c.mae<5));
      assert.ok(item.cues.length>=2 && item.cues.every(c=>c.correlation>.65));
      assert.deepEqual([item.width,item.height],item.aspect==='16:9'?[1920,1080]:[1080,1920]);
      assert.equal(item.channels,2);
    }
  }
});
