import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import * as T from 'three';
import { productOptions, catalog } from '../../src/products/catalog.js';
import { compileFilm } from '../../src/direction/compile.js';
import { makeStoryboard } from '../../src/direction/storyboard.js';
import { sampleFilm } from '../../src/direction/sample.js';
import { parseProject } from '../../src/project/schema.js';
import { encodeProject, decodeProject } from '../../src/project/codec.js';
import { createEditorState } from '../../src/editor/state.js';
import { aspects,durations,rates,sizes } from '../../src/project/profile.js';

const read=path=>JSON.parse(readFileSync(path,'utf8'));
const fixture=id=>read('fixtures/projects/'+(id==='macbook'?'mac-vertical':id)+'.json');
const ids=['macbook','phone','perfume','cosmetic','can'];
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,String(a)+' vs '+b);
const box=object=>new T.Box3().setFromObject(object,true);

test('S051 스마트폰 프레임과 렌즈',async()=>{
  const { buildBody }=await import('../../src/products/phone/body.js');
  for (const depthMm of [5,14]) for (const cornerMm of [4,14]) {
    const root=new T.Group(), options={...productOptions('phone'),depthMm,cornerMm};
    const {lenses,frame}=buildBody(root,options,()=>new T.MeshBasicMaterial(),new T.MeshBasicMaterial());
    assert.equal(lenses.length,3);
    for (const lens of lenses) assert.ok(box(lens).max.z<box(frame).min.z);
    const bounds=compileFilm({...fixture('phone'),product:{id:'phone',options}}).product.bounds;
    const actual=box(root);
    assert.ok(actual.min.z>=bounds.min[2]-1e-5 && actual.max.z<=bounds.max[2]+1e-5);
    root.traverse(node=>{
      if (!node.isMesh) return;
      const {position,normal}=node.geometry.attributes;
      assert.ok(position.array.every(Number.isFinite));
      for (let i=0;i<normal.count;i++) near(new T.Vector3().fromBufferAttribute(normal,i).length(),1);
    });
  }
});

test('S052 스마트폰 화면 켜짐과 뒤집기',async()=>{
  const film=compileFilm(fixture('phone'));
  const cut=film.cuts.find(c=>c.action==='flip');
  const frames=[cut.startFrame,Math.round(cut.startFrame+.68*(cut.endFrame-1-cut.startFrame)),cut.endFrame-1,film.heroFrame];
  const poses=frames.map(f=>sampleFilm(film,f));
  assert.deepEqual(poses,frames.reverse().map(f=>sampleFilm(film,f)).reverse());
  assert.equal(poses[0].screen,0);
  assert.ok(poses[1].screen>0 && poses[1].screen<1);
  near(poses[0].angle,Math.PI);
  near(poses[2].angle,0);
  assert.equal(poses[3].screen,1);
  assert.ok(poses[3].title===1 && poses.every(p=>p.lid===0));
  assert.match(film.cuts[0].target.label,/렌즈/);
});

test('S053 향수병 유리와 내용물',async()=>{
  const { bottleSize }=await import('../../src/products/perfume/glass.js');
  for (const fill of [0,30,90,100]) {
    const opts={...productOptions('perfume'),fill};
    const {radius,inner,base,shoulder,level}=bottleSize(opts);
    assert.ok(radius>inner && base>0 && level<=shoulder+1e-6);
    near(level-base,(shoulder-base)*fill/100);
  }
  for (const fill of [-1,101,'90']) {
    const p=fixture('perfume');
    p.product.options.fill=fill;
    assert.ok(parseProject(p).some(x=>x.path==='product.options.fill'));
  }
});

test('S054 향수 라벨과 캡 공개 연출',async()=>{
  const {capPose}=await import('../../src/products/perfume/actions.js');
  const {bottleSize}=await import('../../src/products/perfume/glass.js');
  const spec=bottleSize(productOptions('perfume'));
  const pose=lift=>capPose(spec,lift);
  assert.ok(pose(0).y>=spec.neckTop);
  assert.ok(pose(.5).y>pose(0).y && pose(1).y>pose(.5).y);
  assert.deepEqual([0,.5,1].map(pose),[1,.5,0].map(pose).reverse());
  const f=compileFilm(fixture('perfume'));
  assert.equal(sampleFilm(f,f.heroFrame).lift,0);
  assert.equal(f.cuts[1].action,'lift');
});

test('S055 화장품 용기와 재질 선택',async()=>{
  const { finishes }=await import('../../src/products/cosmetic/materials.js');
  const { jarSize }=await import('../../src/products/cosmetic/actions.js');
  const p=fixture('cosmetic');
  for (const diameter of [48,118]) {
    const o=p.product.options;
    o.depthMm=o.widthMm=diameter;
    const size=jarSize(o);
    assert.ok(size.neckRadius<size.lidInner && size.lidInner<size.radius);
    near(size.radius,diameter/20);
    for (const finish of ['matte','gloss','metal']) {
      o.finish=finish;
      assert.deepEqual(jarSize(o),size);
      assert.equal(parseProject(p).product.options.color,o.color);
    }
  }
  assert.equal(new Set(Object.values(finishes).map(f=>f.polish)).size,3);
});

test('S056 화장품 뚜껑 회전과 표면 접사',async()=>{
  const { jarSize,lidPose }=await import('../../src/products/cosmetic/actions.js');
  const size=jarSize(productOptions('cosmetic'));
  const [closed,half,open]=[0,.5,1].map(lift=>lidPose(size,lift));
  near(half.y-closed.y,(open.y-closed.y)/2);
  near(half.rotation,open.rotation/2);
  assert.equal(closed.visible,false);
  assert.ok(half.visible && open.visible && closed.y>=size.shoulder);
  const p=fixture('cosmetic');
  p.direction.duration=30;
  p.output.aspect='1:1';
  const f=compileFilm(p);
  assert.match(f.cuts[0].target.label,/각인/);
  assert.ok(f.cuts.find(c=>c.action==='inspect').target.el>15);
});

test('S057 음료 캔 곡면과 손잡이',async()=>{
  const { canProfile }=await import('../../src/products/can/profile.js');
  for (const [d,h] of [[53,166],[66,145]]) {
    const path=canProfile(d/20,h/10);
    assert.equal(Math.min(...path.map(p=>p[1])),0);
    assert.ok(path[0][1]>0 && path[0][0]===0);
    const g=new T.LatheGeometry(path.map(([x,y])=>new T.Vector2(x,y)),160,-Math.PI);
    const a=g.attributes.position;
    for (let i=0;i<path.length;i++) {
      near(new T.Vector3().fromBufferAttribute(a,i).distanceTo(new T.Vector3().fromBufferAttribute(a,i+160*path.length)),0);
    }
  }
  for (const heightMm of [67,248]) {
    const p=fixture('can');
    p.product.options.heightMm=heightMm;
    assert.ok(parseProject(p).some(x=>x.path==='product.options.heightMm'));
  }
});

test('S058 캔 인쇄면과 미세 물방울',async()=>{
  const { dropLayout }=await import('../../src/products/can/drops.js');
  const preview=dropLayout(12,'preview'), full=dropLayout(12,'output');
  assert.ok(preview.length>0 && preview.length<=100 && preview.length<full.length);
  assert.deepEqual(preview,full.slice(0,preview.length));
  assert.deepEqual(full,dropLayout(12,'output'));
  assert.notDeepEqual(full,dropLayout(9,'output'));
  for (const {u,v} of full) assert.ok(Math.abs(u-.5)>.15 || v<.59 || v>.89);
});

test('S059 제품 전환용 공통 옵션 화면',async()=>{
  const {switchProduct,describeOptions}=await import('../../src/editor/options.js');
  const src=fixture('macbook');
  src.direction.style='future';
  src.direction.overrides=[{cutId:'hero',frame:2,yaw:32}];
  const state=createEditorState(src);
  for (const id of ['perfume','can','phone','cosmetic','macbook']) {
    const next=switchProduct(state.current,id);
    assert.deepEqual(next.brand,src.brand);
    assert.equal(next.direction.style,'future');
    assert.deepEqual(next.direction.overrides,[]);
    assert.deepEqual(Object.keys(next.product.options).sort(),describeOptions(id).map(x=>x.key).sort());
    assert.equal('fill' in next.product.options,id==='perfume');
    assert.deepEqual(state.apply(next),[]);
    assert.deepEqual(decodeProject(encodeProject(state.current)),next);
  }
  state.undo();
  assert.equal(state.current.product.id,'cosmetic');
  state.redo();
  assert.deepEqual(state.current.product.options,src.product.options);
  const mixed=fixture('can');
  mixed.product.options.fill=30;
  assert.ok(parseProject(mixed).some(x=>x.path==='product.options.fill'));
  assert.ok(Array.isArray(parseProject({...fixture('mac-reference'),product:fixture('phone').product})));
});

test('S060 누적 다섯 제품 검수',async()=>{
  const {checkCatalog}=await import('../flows/five-products.mjs');
  assert.ok(ids.every(id=>Object.hasOwn(catalog,id)));
  let profiles=0;
  for (const id of ids) for (const aspect of aspects) for (const duration of durations)
    for (const fps of rates) for (const size of sizes) {
      const p=fixture(id);
      p.direction.duration=duration;
      Object.assign(p.output,{aspect,fps,size});
      const film=compileFilm(p);
      assert.ok(makeStoryboard(film,film.profile).every(c=>c.actionLabel && c.moveLabel));
      for (const c of film.cuts) {
        assert.ok(['orbit','still'].includes(c.action) || film.product.actions[c.action]);
        for (const index of [c.startFrame,Math.floor((c.startFrame+c.endFrame)/2),c.endFrame-1]) {
          const pose=sampleFilm(film,index);
          assert.ok(pose.dist>3.6 && pose.dist<320 && pose.focus.every(Number.isFinite));
          assert.equal(pose.name,c.id);
        }
      }
      assert.equal(sampleFilm(film,fps*duration-1).title,1);
      profiles++;
    }
  assert.equal(profiles,800);
  const report=checkCatalog(ids,aspects);
  const saved=read('evidence/products/results.json');
  assert.equal(report.length,20);
  assert.deepEqual(saved.frames.map(f=>f.shot),report);
  assert.ok(saved.frames.every(f=>f.margin>=0));
  assert.equal(new Set(saved.frames.map(f=>f.sha256)).size,20);
  assert.deepEqual(saved.movies.map(m=>m.id),ids);
  const decoded=read('evidence/products/decoded.json');
  assert.equal(decoded.comparisons.length,25);
  for (const id of ids) {
    const checks=decoded.comparisons.filter(c=>c.id===id);
    assert.deepEqual([checks.length,checks[0].index,checks.at(-1).index],[5,0,299]);
    assert.ok(checks.every(c=>c.mae>=0 && c.mae<5));
  }
  for (const file of [...saved.frames,...saved.movies,...saved.details,decoded]) {
    const bytes=readFileSync('evidence/products/'+file.file);
    assert.equal(createHash('sha256').update(bytes).digest('hex'),file.sha256);
    if (file.id) {
      assert.ok(file.ok && file.timestamps===300 && file.audioSeconds===5);
      assert.deepEqual([file.video,file.audio,file.channels,file.sampleRate],['h264','aac',2,48000]);
      assert.equal(bytes.length,file.bytes);
      assert.equal(bytes.toString('ascii',4,8),'ftyp');
      assert.deepEqual([file.width,file.height,file.frames,file.fps,file.seconds],[1080,1920,300,60,5]);
    } else assert.equal(bytes.readUInt16BE(0),0xffd8);
  }
});
