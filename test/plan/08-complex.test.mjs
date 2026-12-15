import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {catalog,productOptions} from '../../src/products/catalog.js';
import {encodeProject,decodeProject} from '../../src/project/codec.js';
import {parseProject} from '../../src/project/schema.js';
import {compileFilm} from '../../src/direction/compile.js';
import {sampleFilm} from '../../src/direction/sample.js';
import {makeStoryboard} from '../../src/direction/storyboard.js';
import {aspects,durations,rates,sizes} from '../../src/project/profile.js';
import {switchProduct} from '../../src/editor/options.js';

const read=file=>JSON.parse(readFileSync(file,'utf8'));
const fixture=id=>read('fixtures/projects/'+id+'.json');
const near=(a,b,tol=1e-5)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b);
const samples=Array.from({length:101},(_,i)=>i/100);
function regular(g) {
  const pos=g.attributes.position,indices=g.index.array;
  for (const k of ['position','normal','uv']) assert.ok(g.attributes[k].array.every(Number.isFinite));
  const at=i=>new T.Vector3().fromBufferAttribute(pos,indices[i]);
  for (let i=0;i<indices.length;i+=3) {
    const a=at(i),n=at(i+1).sub(a).cross(at(i+2).sub(a));
    assert.ok(n.lengthSq()>1e-18,'collapsed face '+i);
  }
}

test('S071 스니커즈 밑창 윤곽',async()=>{
  const {shoeSize,solePoint,soleWall}=await import('../../src/products/sneaker/sole.js');
  for (const lengthMm of [230,310]) for (const side of [-1,1]) {
    const p=shoeSize({...productOptions('sneaker'),lengthMm},side);
    const wall=soleWall(p);
    regular(wall);
    for (const t of samples.slice(1,-1)) {
      const a=solePoint(p,t,-1,0),b=solePoint(p,t,1,0);
      near(a.x,(t-.5)*lengthMm/10);
      assert.ok(a.z<b.z && a.y>=0 && b.y>=0 && solePoint(p,t,1,1).y>b.y);
    }
    near(solePoint(p,.2,1,0).y,0);
    near(solePoint(p,.7,1,0).y,0);
    assert.ok(solePoint(p,.99,1,0).y>1);
    wall.dispose();
  }
});

test('S072 스니커즈 갑피와 안감',async()=>{
  const {shoeSize,solePoint}=await import('../../src/products/sneaker/sole.js');
  const {upperPoint,upperShell}=await import('../../src/products/sneaker/upper.js');
  for (const lengthMm of [230,310]) for (const heightMm of [95,135]) {
    const p=shoeSize({...productOptions('sneaker'),lengthMm,heightMm},1);
    for (const side of [-1,1]) {
      const surface=upperShell(p,side);
      regular(surface);
      for (const t of samples) near(upperPoint(p,t,side,0).distanceTo(solePoint(p,t,side,1)),0);
    }
    assert.ok(upperPoint(p,.21,1,1).z-upperPoint(p,.21,-1,1).z>p.w*.35);
    near(upperPoint(p,.68,1,1).distanceTo(upperPoint(p,.68,-1,1)),0);
  }
});

test('S073 신발끈과 직물·고무 표현',async()=>{
  const {shoeSize}=await import('../../src/products/sneaker/sole.js');
  const {lacePaths}=await import('../../src/products/sneaker/laces.js');
  for (const side of [-1,1]) for (const heightMm of [95,113,135])
  for (const lengthMm of [230,275,310]) for (const widthMm of [92,105,118]) for (const soleMm of [24,32,38]) {
    const {pairs,holes,radius}=lacePaths(shoeSize({...productOptions('sneaker'),heightMm,lengthMm,widthMm,soleMm},side));
    assert.equal(holes.length,6);
    assert.equal(pairs.length,5);
    pairs.forEach(([a,b],i)=>{
      for (const [j,c] of [a,b].entries()) {
        near(c.getPoint(0).distanceTo(holes[i][j]),0);
        near(c.getPoint(1).distanceTo(holes[i+1][1-j]),0);
      }
      assert.ok(a.getPoint(.5).y-b.getPoint(.5).y>2*radius);
      const other=b.getPoints(120);
      let gap=Infinity;
      for (const q of a.getPoints(120)) for (const r of other) gap=Math.min(gap,r.distanceToSquared(q));
      assert.ok(Math.sqrt(gap)>radius*2+.005,'crossing '+[side,heightMm,lengthMm,widthMm,soleMm,i]);
    });
  }
});

test('S074 신발 한 켤레 배치와 공개',async()=>{
  const {sampleSneaker}=await import('../../src/products/sneaker/actions.js');
  const p=fixture('sneaker');
  for (const pairs of ['single','pair']) {
    p.product.options.pairs=pairs;
    const poses=samples.map(t=>sampleSneaker(p.product.options,t));
    assert.deepEqual(poses,samples.slice().reverse().map(t=>sampleSneaker(p.product.options,t)).reverse());
    for (const row of poses) {
      assert.equal(row.length,pairs==='pair'?2:1);
      if (row.length===2) {
        assert.ok(row[1].x-row[0].x>p.product.options.widthMm/10);
        near(row[0].x,-row[1].x); near(row[0].yaw+row[1].yaw,-Math.PI);
      }
    }
    for (const aspect of ['9:16','4:5']) {
      p.output.aspect=aspect;
      const film=compileFilm(p),last=film.profile.frameCount-1;
      assert.deepEqual(sampleFilm(film,last).shoes,poses.at(-1));
    }
  }
});

test('S075 자동차 비례와 차체 곡면',async()=>{
  const {carSize,bodySurface,sectionAt}=await import('../../src/products/car/body.js');
  for (const lengthMm of [4100,4900]) for (const widthMm of [1750,2110]) for (const heightMm of [1300,1550]) {
    const p=carSize({...productOptions('car'),lengthMm,widthMm,heightMm});
    for (const side of [-1,1]) regular(bodySurface(p,side));
    for (const t of samples) for (const v of [0,.25,.5,.75,1]) {
      const a=sectionAt(p,t,v,1),b=sectionAt(p,t,v,-1);
      near(a.x,b.x); near(a.z,-b.z); near(a.y,b.y);
      assert.ok(a.z>=0 && a.y>0 && a.y<=p.h);
    }
    near(p.axles[1]-p.axles[0],p.wheelbase);
    for (const x of p.axles) assert.ok(sectionAt(p,x/p.l+.5,0,1).y>2*p.r);
  }
});

test('S076 자동차 유리와 패널·조명',async()=>{
  const {carSize}=await import('../../src/products/car/body.js');
  const {windowPoint}=await import('../../src/products/car/glazing.js');
  const {carFinish}=await import('../../src/products/car/trim.js');
  const p=carSize(productOptions('car'));
  for (const t of samples) {
    const a=windowPoint(p,t,0,1),b=windowPoint(p,t,1,1);
    assert.ok(b.y>a.y && b.z<a.z);
    near(a.z,-windowPoint(p,t,0,-1).z);
  }
  assert.ok(carFinish.glass<carFinish.paint);
});

test('S077 타이어와 차륜 움직임',async()=>{
  const {carSize}=await import('../../src/products/car/body.js');
  const {wheelPose,wheelCenters}=await import('../../src/products/car/wheels.js');
  const p=carSize(productOptions('car')),wheels=wheelCenters(p);
  assert.equal(wheels.length,4);
  for (const {x,y,z} of wheels) {
    near(y-p.r,0);
    assert.ok(p.axles.includes(x));
    const s=Math.sign(z);
    near(wheelPose(2*Math.PI*p.r,p.r,s)*s,-Math.PI*2);
    near(wheelPose(0,p.r,s),0);
  }
});

test('S078 차량 공개와 반사광 이동',()=>{
  const p=fixture('car');
  for (const [aspect,duration] of [['16:9',15],['9:16',5]]) for (const drive of ['roll','park']) {
    p.output.aspect=aspect; p.direction.duration=duration; p.product.options.drive=drive;
    const f=compileFilm(p),c=f.cuts.find(c=>c.id==='action');
    assert.deepEqual(f.issues,[]);
    const at=u=>sampleFilm(f,c.startFrame+Math.round((c.endFrame-c.startFrame-1)*u));
    const path=samples.map(at);
    assert.deepEqual(path,samples.slice().reverse().map(at).reverse());
    near(at(0).lamps,0); near(at(1).lamps,1); near(at(1).travel,0);
    assert.ok(at(0).sweep<at(1).sweep && at(0).yaw!==at(1).yaw);
    if (drive==='park') assert.ok(path.every(s=>s.travel===0));
    else assert.ok(at(0).travel<at(.6).travel);
    assert.equal(sampleFilm(f,f.profile.frameCount-1).lamps,1);
  }
});

test('S079 열 제품의 카탈로그 통합',async()=>{
  const {listTemplates,templateProject}=await import('../../src/editor/gallery.js');
  const summaries=listTemplates();
  assert.equal(summaries.length,10);
  assert.deepEqual(summaries.map(s=>s.id),Object.keys(catalog));
  assert.equal(new Set(summaries.map(s=>s.example)).size,10);
  for (const {id,example,options,unsupported,shots} of summaries) {
    assert.ok(unsupported && shots.length>=3);
    const p=templateProject(id,{[example]:JSON.stringify(fixture(example))});
    assert.deepEqual(p,fixture(example)); assert.equal(p.product.id,id);
    assert.deepEqual(p,decodeProject(encodeProject(p)));
    const changed=switchProduct(fixture('can'),id);
    assert.deepEqual(parseProject(changed),changed);
    assert.deepEqual(options.map(o=>o.key).sort(),Object.keys({...productOptions(id),...p.product.options}).sort());
    for (const o of options) assert.ok(o.optional || Object.hasOwn(p.product.options,o.key));
    for (const aspect of aspects) for (const size of sizes) for (const fps of rates) for (const duration of durations) {
      const film=compileFilm({...p,direction:{...p.direction,duration},output:{...p.output,aspect,size,fps}});
      const fallback=duration>=20 && ['can','cosmetic','phone','perfume'].includes(id);
      assert.deepEqual(film.issues.map(i=>i.path),fallback?['parts']:[]);
      if (fallback) {
        assert.equal(film.cuts.find(c=>c.id==='parts').action,'orbit');
        assert.match(film.issues[0].reason,/분리/);
      }
      for (const c of makeStoryboard(film,film.profile)) {
        assert.ok(c.actionLabel);
        for (const i of c.frames) {
          const pose=sampleFilm(film,i);
          assert.ok(pose.dist>3.6 && pose.dist<295 && pose.focus.every(Number.isFinite),id+' '+c.id+' '+pose.dist);
        }
      }
    }
  }
});

test('S080 열 제품 통합 품질 검수',async()=>{
  const {reviewTemplates}=await import('../flows/catalog.mjs');
  const data=read('evidence/products/ten/report.json');
  const ten=reviewTemplates();
  assert.deepEqual(data.projects,ten);
  assert.equal(ten.length,10);
  assert.equal(new Set(ten.map(p=>p.brand.name)).size,1);
  assert.equal(data.photos.length,40);
  assert.equal(data.movies.length,11);
  for (const {product:{id}} of ten) {
    for (const aspect of aspects) {
      const shot=data.photos.find(q=>q.id===id&&q.aspect===aspect);
      assert.ok(shot.margin>=0 && shot.customMargin>=0 && shot.changed && shot.seek);
    }
    const video=data.movies.find(m=>m.id===id&&m.aspect==='9:16');
    assert.ok(video.ok && video.fps===60 && video.frames===300 && video.renderSeconds>0);
  }
  assert.ok(data.movies.some(m=>m.id==='car'&&m.aspect==='16:9'&&m.videoSeconds===15));
  assert.equal(data.examples.length,11);
  const wide=data.sheets.find(q=>q.file==='car-motion.jpg');
  assert.equal(wide.fullShots.length,2);
  assert.ok(wide.fullShots.every(q=>q.margin>0));
  for (const q of data.photos.filter(q=>q.id==='sneaker')) assert.ok(q.pairGap>0);
  for (const media of [...data.photos,...data.movies,...data.sheets,...data.examples]) {
    const digest=createHash('sha256').update(readFileSync('evidence/products/ten/'+media.file)).digest('hex');
    assert.equal(media.sha256,digest);
  }
  for (const m of data.movies) {
    assert.ok(m.ok && m.videoSeconds===m.audioSeconds && m.timestamps===m.frames);
    assert.equal(m.comparisons.length,m.aspect==='16:9'?9:6);
    assert.ok(m.cues.length && m.cues.every(c=>c.correlation>.65));
    const example=read('evidence/products/ten/'+m.file.replace('.mp4','.json'));
    assert.equal(example.product.id,m.id);
    assert.deepEqual(example,decodeProject(encodeProject(example)));
    assert.ok(m.comparisons.length>=6 && m.comparisons.every(c=>c.mae<5));
  }
});
