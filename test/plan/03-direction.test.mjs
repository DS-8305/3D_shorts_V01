import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { aspects, sizes, rates, durations, resolveProfile } from '../../src/project/profile.js';
import { encodeProject, decodeProject } from '../../src/project/codec.js';

const json = path => JSON.parse(readFileSync(path, 'utf8'));
const example = id => json('fixtures/projects/' + id + '.json');
const can = example('can'), mac = example('mac-default'), cream = example('cosmetic');
const profile = resolveProfile(can.output, 5);
const director = () => import('../../src/direction/compile.js');
const midpoint = c => Math.floor((c.startFrame+c.endFrame-1)/2);

test('S021 제품별 촬영 지점과 대체 컷', async () => {
  const { resolveAnchor } = await import('../../src/direction/anchors.js');
  const model = { anchors: { full: {}, surface: {} }, actions: { turn() {} } };
  const selected = resolveAnchor(model, { anchor:'feature', action:'open' });
  assert.equal(selected.anchor,'full');
  assert.equal(selected.action,'orbit');
  assert.match(selected.reason,/open/);
  assert.equal(resolveAnchor(model,{anchor:'brand'}).anchor, 'surface');
  assert.throws(() => resolveAnchor({anchors:{}},{anchor:'detail'}), /full/);
});

test('S022 길이별 컷 자동 배분', async () => {
  const { planCuts } = await import('../../src/direction/sequence.js');
  const { describeProduct } = await import('../../src/products/shots.js');
  for (const duration of durations) for (const fps of rates) {
    const p = resolveProfile({...can.output,fps}, duration);
    const cuts = planCuts(describeProduct(can.product), p, 'minimal');
    let cursor = 0;
    for (const c of cuts) {
      assert.equal(c.startFrame,cursor);
      assert.ok(c.endFrame > cursor && Number.isInteger(c.endFrame));
      cursor = c.endFrame;
    }
    assert.equal(cursor, fps*duration);
    assert.ok(cursor-cuts.at(-1).startFrame >= fps);
    if (duration===5 && fps===24) assert.equal(cursor,120);
  }
});

test('S023 카메라 이동과 초점 보간', async () => {
  const { sampleCamera } = await import('../../src/direction/camera.js');
  const start = { frame:0, yaw:359, el:8, focus:[0,2,0], dist:42, fov:28, focusOffset:0, roll:0, aperture:1 };
  const end = { ...start, frame:20, yaw:1, el:16, dist:32, focus:[4,2,0], focusOffset:2 };
  const cut = { startFrame:0,endFrame:21,minDistance:10 };
  const sample = frame => sampleCamera([start,end],frame,cut);
  const samples = [0,10,20].map(sample);
  assert.equal(samples[0].yaw,359);
  assert.equal(samples[2].yaw,1);
  assert.equal(samples[1].yaw % 360,0);
  assert.equal(samples[1].focusOffset,1);
  assert.deepEqual(samples[1].focus,[2,2,0]);
  assert.deepEqual([20,10,0].map(sample),samples.reverse());
  for (const bad of [{dist:0},{dist:9},{frame:0},{fov:NaN},{focusOffset:-90}]) {
    assert.throws(() => sampleCamera([start,{...end,...bad}],0,cut));
  }
});

test('S024 회전·접사·줌 연출', async () => {
  const { compileFilm } = await director();
  const { sampleFilm } = await import('../../src/direction/sample.js');
  const film = compileFilm(mac);
  for (const kind of ['orbit','macro','zoom']) {
    const c = film.cuts.find(c => c.move === kind);
    const [a,b,z] = [c.startFrame,midpoint(c),c.endFrame-1].map(i => sampleFilm(film,i));
    const prop = {orbit:'yaw',macro:'dist',zoom:'fov'}[kind];
    assert.notEqual(a[prop],b[prop]);
    assert.notEqual(b[prop],z[prop]);
    assert.equal(z[prop],c.keys.at(-1)[prop]);
    if (kind==='zoom') for (const k of ['yaw','dist','el','focus']) assert.deepEqual(a[k],z[k]);
    if (kind==='macro') {
      assert.ok(a.dist > z.dist && z.dist >= c.minDistance);
      assert.deepEqual(a.focus,z.focus);
    }
  }
});

test('S025 제품 동작과 분해 연출', async () => {
  const { sampleAction } = await import('../../src/direction/actions.js');
  const { describeProduct } = await import('../../src/products/shots.js');
  const { createParts } = await import('../../src/products/macbook/parts.js');
  const hinge = new T.Group();
  hinge.position.set(0,1.377,-10.82);
  const initial = hinge.position.clone();
  const parts = createParts(hinge,22);
  const model = describeProduct(mac.product);
  const evaluate = phase => {
    const state = sampleAction('explode',phase,model);
    parts.separate(state.separation);
    return hinge.position.clone();
  };
  assert.ok(Object.values(sampleAction('explode',.5,model)).every(Number.isFinite));
  const peak = evaluate(.5);
  assert.ok(peak.y > initial.y);
  assert.deepEqual(evaluate(1),initial);
  assert.deepEqual(evaluate(.5),peak);
  assert.deepEqual(evaluate(0),initial);
  assert.equal(sampleAction('explode',.5,describeProduct(can.product)).separation,0);
  assert.equal(sampleAction('open',1,model).lid,106);
  assert.equal(sampleAction('lift',1,describeProduct(cream.product)).lift,0);
  const { compileFilm }=await director();
  const { sampleFilm }=await import('../../src/direction/sample.js');
  const demo=p=>compileFilm({...p,direction:{...p.direction,duration:30}});
  const jarDemo=demo(cream),canDemo=demo(can);
  const detail=jarDemo.cuts.find(c=>c.id==='feature');
  assert.equal(sampleFilm(jarDemo,midpoint(detail)).lift,1);
  for (const edge of [detail.startFrame,detail.endFrame]) {
    assert.equal(sampleFilm(jarDemo,edge-1).lift,sampleFilm(jarDemo,edge).lift);
  }
  assert.equal(sampleFilm(jarDemo,jarDemo.heroFrame).lift,0);
  const { creamSurface }=await import('../../src/products/packaging/shapes.js');
  const swirl=creamSurface(3,4);
  swirl.computeBoundingBox();
  assert.ok(swirl.boundingBox.max.y>4.5 && swirl.boundingBox.min.y>=4);
  const normals=swirl.attributes.normal;
  for (let i=0;i<normals.count;i++) assert.ok(normals.getY(i)>0);
  swirl.dispose();
  const spin=canDemo.cuts.find(c=>c.id==='action');
  assert.ok(Math.abs(sampleFilm(canDemo,spin.startFrame).angle)>=2*Math.PI);
  assert.match(canDemo.cuts.find(c=>c.id==='parts').reason,/분리/);
});

test('S026 스타일과 배경 프리셋', async () => {
  const { resolveLook } = await import('../../src/direction/looks.js');
  const { compileFilm } = await director();
  const p = structuredClone(can);
  p.product.options.color = '#000000';
  const lights = new Set(), timings = new Set();
  for (const style of ['minimal','luxury','future']) for (const bg of ['black','white','gradient']) {
    Object.assign(p.direction,{style,background:bg});
    const film = compileFilm(p);
    assert.deepEqual(film.look,resolveLook(style,bg));
    assert.equal(film.look.background,bg);
    lights.add(film.look.temperature);
    timings.add(film.cuts[0].endFrame);
    assert.equal(p.product.options.color,'#000000');
  }
  assert.equal(lights.size,3);
  assert.equal(timings.size,3);
  assert.throws(() => resolveLook('bogus','black'));
});

test('S027 비율별 제목과 엔드카드', async () => {
  const { planTitles } = await import('../../src/direction/titles.js');
  const { compileFilm } = await director();
  for (const aspect of aspects) {
    const p=structuredClone(can);
    p.output.aspect=aspect;
    p.brand.productName='제주에서 직접 키운 상큼한 유자 스파클링';
    const { cuts, profile, titles:[cue] }=compileFilm(p);
    assert.ok(cue.endFrame - cue.readFrame >= profile.fps);
    assert.ok(cue.box.x>0 && cue.box.x+cue.box.width<profile.width && cue.box.y>0);
    assert.equal(cue.dedicated,false);
    const [conflict] = planTitles(p.brand,cuts,profile,{x:0,y:0,width:profile.width,height:profile.height});
    assert.equal(conflict.dedicated,true);
  }
});

test('S028 자동 연출과 수동 편집 결합', async () => {
  const { compileFilm } = await director();
  const { sampleFilm } = await import('../../src/direction/sample.js');
  const a = compileFilm(mac), p=structuredClone(mac);
  assert.deepEqual(a,compileFilm(mac));
  const orbit=a.cuts.find(c=>c.id==='orbit');
  const frame=midpoint(orbit)-orbit.startFrame;
  p.direction.overrides=[{cutId:'orbit',frame,yaw:12,fov:32}];
  assert.deepEqual(decodeProject(encodeProject(p)),p);
  const b=compileFilm(p);
  assert.equal(b.cuts.find(c=>c.id==='orbit').locked,true);
  assert.equal(sampleFilm(b,midpoint(orbit)).yaw,12);
  assert.deepEqual(a.cuts.filter(c=>c!==orbit),b.cuts.filter(c=>c.id!=='orbit'));
  assert.ok(b.events.some(e=>e.type==='title'));
  assert.throws(()=>sampleFilm(b,b.profile.frameCount));
  assert.deepEqual(sampleFilm(b,0),sampleFilm(a,0));
  p.direction.duration=5;
  assert.match(compileFilm(p).issues[0].reason,/orbit/);
  assert.equal(p.direction.overrides.length,1);
  p.direction.overrides=[{cutId:'hero',frame:999,yaw:5}];
  assert.match(compileFilm(p).issues[0].reason,/999/);
  p.direction.overrides.push(p.direction.overrides[0]);
  assert.throws(()=>encodeProject(p));
  for (const bad of [null, {cutId:'hero',frame:-1}, {cutId:'hero',frame:0,fov:0}, {cutId:'hero',frame:0,bad:9}]) {
    p.direction.overrides=[bad];
    assert.throws(()=>encodeProject(p));
  }
});

test('S029 초보자용 광고 레시피 세 가지', async () => {
  const { recipes, applyRecipe } = await import('../../src/presets/recipes.js');
  const { compileFilm } = await director();
  const p=structuredClone(mac);
  for (const product of [mac,cream,can]) {
    const combos=recipes.map(r=>applyRecipe(product,r.id));
    assert.deepEqual(combos.map(c=>c.direction.duration),[5,15,30]);
    assert.deepEqual(combos.map(c=>c.output.aspect),['9:16','16:9','16:9']);
    const counts=combos.map(c=>compileFilm(c).cuts.length);
    assert.ok(counts[0] < counts[1] && counts[1] < counts[2]);
    for (const c of combos) {
      assert.deepEqual(c.brand,product.brand);
      assert.deepEqual(c.product,product.product);
      assert.deepEqual(decodeProject(encodeProject(c)),c);
    }
  }
  assert.deepEqual(applyRecipe(p,recipes[0].id),example('mac-vertical'));
  assert.deepEqual(p,mac);
  assert.throws(()=>applyRecipe(p,'bad'));
  const invalid=structuredClone(p);
  invalid.direction.style=['minimal'];
  assert.throws(()=>encodeProject(invalid));
});

test('S030 연출 검수용 장면표', async () => {
  const { compileFilm } = await director();
  const { sampleFilm } = await import('../../src/direction/sample.js');
  const { makeStoryboard } = await import('../../tools/storyboard.mjs');
  let count=0;
  for (const p of [can,cream,mac]) for (const aspect of aspects) for (const size of sizes)
    for (const fps of rates) for (const duration of durations) {
      const film=compileFilm({...p,output:{...p.output,aspect,size,fps},direction:{...p.direction,duration}});
      const board=makeStoryboard(film,film.profile);
      let cursor=0;
      for (const row of board) {
        assert.equal(row.startFrame,cursor);
        for (const frame of row.frames) {
          const pose=sampleFilm(film,frame);
          assert.equal(pose.name,row.id);
          assert.ok(pose.dist>3.6 && pose.dist<320);
        }
        cursor=row.endFrame;
      }
      assert.equal(cursor,fps*duration);
      assert.equal(sampleFilm(film,cursor-1).title,1);
      count++;
    }
  assert.equal(count,480);
  const result=json('evidence/direction/results.json');
  assert.equal(result.boards.length,9);
  assert.equal(result.timelines,480);
  const { verified }=await import('../../tools/reference.mjs');
  for (const asset of [...result.boards,result.styles,result.titles]) assert.ok(verified(asset,'.').length);
  assert.deepEqual(result.playback.map(p=>p.seconds),[5,30]);
  for (const p of result.playback) {
    assert.ok(Math.abs(p.elapsedMs-p.seconds*1000)<1000 && p.draws>0);
    assert.deepEqual(p.cuts,result.boards.find(b=>b.recipe===p.recipe && b.product===p.product).rows.map(c=>c.id));
  }
  const profiles=json('evidence/direction/profiles.json');
  assert.equal(profiles.length,160);
  for (const row of profiles) {
    for (const project of [mac,can,cream]) {
      const p=structuredClone(project);
      Object.assign(p.output,{aspect:row.aspect,size:row.size,fps:row.fps});
      p.direction.duration=row.duration;
      assert.deepEqual(row.ends[p.product.id],compileFilm(p).cuts.map(c=>c.endFrame));
    }
  }
});
