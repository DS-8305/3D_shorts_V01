import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { cleanMatte,cropDepth,decodeBytes,encodeBytes,validRange } from '../../src/brand/view.js';
import { reliefGeometry } from '../../src/engine/relief-mesh.js';
import { compileFilm } from '../../src/direction/compile.js';
import { sampleFilm } from '../../src/direction/sample.js';
import { parseProject } from '../../src/project/schema.js';
import { makeStory } from '../../src/editor/recommend.js';
import { analyzeView } from '../../tools/vision.mjs';

function silhouette() {
  const width=70,height=54;
  const data=new Uint8ClampedArray(width*height*4);
  for(let y=4;y<50;y++) for(let x=3;x<67;x++){
    if((x>38&&x<56&&y>10&&y<38) || (x>29&&x<34)) continue;
    data.set([186,50,63,255],4*(y*width+x));
  }
  return {width,height,data};
}
const ramp=encodeBytes(Uint8Array.from({length:65536},(_,i)=>i%256));
const settings={amount:60,finish:'auto',depth:ramp};

test('사진 입체화 · 분리된 두 부품과 내부 구멍을 닫힌 입체로 보존',()=>{
  const g=reliefGeometry(silhouette(),settings);
  const edges=new Map();
  const index=g.index.array;
  for(let i=0;i<index.length;i+=3) for(let j=0;j<3;j++){
    const a=index[i+j],b=index[i+(j+1)%3];
    const key=a<b?a+','+b:b+','+a;
    const counts=edges.get(key)??[0,0];
    counts[a<b?0:1]++;
    edges.set(key,counts);
  }
  for(const pair of edges.values()) assert.deepEqual(pair,[1,1]);
  assert.ok(g.boundingBox.max.z-g.boundingBox.min.z>.1);
  const obj=new T.Mesh(g,new T.MeshBasicMaterial());
  const cast=(x,y=27)=>new T.Raycaster(new T.Vector3((x-34.5)/70,(26.5-y)/70,1),new T.Vector3(0,0,-1)).intersectObject(obj);
  assert.ok(cast(7).length && cast(64).length);
  assert.equal(cast(48).length,0);
  assert.equal(cast(31).length,0);
  assert.ok(cast(7)[0].point.z<cast(64)[0].point.z);
  assert.ok(Math.abs(cast(7)[0].uv.x-7.5/70)<.001);
  assert.ok(g.attributes.normal.array.every(Number.isFinite));
  const flat=reliefGeometry(silhouette(),{amount:0});
  assert.equal(flat.boundingBox.max.z-flat.boundingBox.min.z,0);
});

test('사진 입체화 · 깊이 좌표의 자르기, 방향과 상하위 바이트 검증',()=>{
  const range=Uint8Array.from({length:518*518},(_,i)=>Math.round(255*Math.floor(i/518)/517));
  const text=cropDepth(range,{x:90,y:100,w:40,h:200},400,400);
  assert.ok(validRange(text));
  const field=decodeBytes(text);
  assert.ok(Math.abs(field[0]-64)<=1 && Math.abs(field.at(-1)-191)<=1);
  assert.ok(!validRange(text.slice(1))&&!validRange(text.replace(/^./,' ')));
  assert.ok(!validRange('data:text/plain;base64,'+text));
});

test('사진 입체화 · 장식 조각만 제거하고 다른 제품과 손잡이 구멍 유지',()=>{
  const {data,width,height}=silhouette();
  const alpha=data.filter((_,i)=>i%4===3);
  alpha[0]=255;
  // A detached letter with a small inner hole must not leave a floating dot.
  for(let y=0;y<3;y++) for(let x=11;x<14;x++) alpha[y*width+x]=255;
  alpha[width+12]=0;
  cleanMatte(alpha,width,height,alpha.filter(Boolean).length);
  assert.equal(alpha[0],0);
  assert.equal(alpha[width+12],0);
  assert.equal(alpha[width*26+42],0);
  assert.equal(alpha[width*26+62],255);
  assert.equal(alpha[width*26+9],255);
});

test('사진 입체화 · 분류 결과와 독립적인 연출, 프로젝트 검증과 정확한 재탐색',()=>{
  const base=JSON.parse(readFileSync('examples/photo-story.json','utf8'));
  const make=id=>makeStory(base,{brand:base.brand,id,items:base.story.items.slice(0,1),relief:settings});
  const p=make('car');
  assert.deepEqual(parseProject(p),p);
  const film=compileFilm(p);
  assert.deepEqual(film,compileFilm(make('lipTint')));
  assert.ok(film.product.relief && film.photosOnly && film.profile.frameCount===2400);
  assert.ok(film.events.every(e=>['cut','title'].includes(e.type)));
  assert.equal(sampleFilm(film,0).yaw,0);
  assert.equal(sampleFilm(film,2399).yaw,0);
  for(let i=0;i<2400;i+=29) assert.ok(Math.abs(sampleFilm(film,i).yaw)<=18);
  assert.deepEqual(sampleFilm(film,913),sampleFilm(compileFilm(p),913));
  for(const invalid of [{depth:'invalid'},{finish:'script'},{amount:-2},{amount:101},{amount:null},{url:'http://example.com'}]){
    const project=structuredClone(p);
    Object.assign(project.story.relief,invalid);
    assert.ok(Array.isArray(parseProject(project)));
  }
  p.story.items.push(p.story.items[0]);
  assert.ok(Array.isArray(parseProject(p)));
});

test('사진 입체화 · 크기·형식이 맞지 않는 데이터는 추론 전에 거부',async()=>{
  await assert.rejects(analyzeView('bad'),/RGB/);
  await assert.rejects(analyzeView('!'.repeat(1024*1024*4)),/RGB/);
});
