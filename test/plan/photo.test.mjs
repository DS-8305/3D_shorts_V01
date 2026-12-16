import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { encodeProject,decodeProject } from '../../src/project/codec.js';
import { parseProject } from '../../src/project/schema.js';
import { switchProduct } from '../../src/editor/options.js';
import { jobKey } from '../../src/batch/identity.mjs';
import { parseBatch } from '../../src/batch/import.mjs';
import { resolveProfile } from '../../src/project/profile.js';
import { photoBox, palette } from '../../src/brand/photo.js';

const can=JSON.parse(readFileSync('fixtures/projects/can.json'));
const photo={mode:'ending',src:'data:image/webp;base64,UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA'};
const p={...can,photo};

test('사진 설정은 프로젝트와 큐의 일부이며 다른 제품으로 넘어가지 않는다',()=>{
  assert.deepEqual(decodeProject(encodeProject(p)),p);
  assert.notEqual(jobKey(p),jobKey(can));
  const label={...p,photo:{...photo,mode:'surface'}};
  assert.notEqual(jobKey(label),jobKey(p));
  assert.equal(switchProduct(p,'watch').photo,undefined);
  const {rows}=parseBatch('[{"product":"can"},{"product":"car"}]','json',label);
  assert.deepEqual(rows.map(r=>r.project.photo),[label.photo,undefined]);
});
test('외부 주소, 잘못된 사진과 지원하지 않는 표면은 거부한다',()=>{
  for(const value of [null,{...photo,src:'https://example.org/test.jpg'},{...photo,src:'data:image/webp;base64,QUJD'},
    {...photo,mode:'test'},{...photo,path:'C:/photo.png'},{...photo,src:photo.src+'a'.repeat(850000)}]) {
    assert.ok(Array.isArray(parseProject({...can,photo:value})));
  }
  assert.ok(Array.isArray(parseProject({...switchProduct(p,'car'),photo:{...photo,mode:'surface'}})));
  assert.ok(Array.isArray(parseProject({...JSON.parse(readFileSync('fixtures/projects/mac-reference.json')),photo})));
});
test('세로·가로·정사각·피드에서 원본 비율과 여백을 유지한다',()=>{
  for(const aspect of ['9:16','16:9','1:1','4:5']){
    const {width,height}=resolveProfile({...can.output,aspect},5);
    for(const ratio of [.3,1,1.77,4]){
      const b=photoBox({x:10,y:20,width:width-20,height:height-40},ratio,1);
      assert.ok(b.x>=9.99 && b.y>=19.99 && b.x+b.width<=width-9.99 && b.y+b.height<=height-19.99);
      assert.ok(Math.abs(b.width/b.height-ratio)<1e-6);
    }
  }
});
test('사진 팔레트는 투명 픽셀과 밝은 배경보다 상품 색상을 우선한다',()=>{
  const rgba=[...[255,255,255,255],255,255,255,255,210,40,90,255,0,0,0,0];
  assert.equal(palette(rgba)[0],'#d2285a');
  assert.deepEqual(palette([0,0,0,0]),[]);
});
