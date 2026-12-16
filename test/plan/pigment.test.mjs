import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pigmentProfile} from '../../src/brand/pigment.js';
import {makeStory,suggestProduct,composeCopy} from '../../src/editor/recommend.js';
import {parseProject} from '../../src/project/schema.js';
import {productOptions} from '../../src/products/catalog.js';
import {compileFilm} from '../../src/direction/compile.js';
import {sampleFilm} from '../../src/direction/sample.js';
import {encodeProject,decodeProject} from '../../src/project/codec.js';
const base=JSON.parse(readFileSync('examples/photo-can.json'));
const items=[{src:base.photo.src,caption:''}];
const brand=composeCopy('PETAL STUDIO\nRose lip tint','lipTint');

test('반사광과 배경을 제외하고 기울어진 립 컬러의 안쪽 색을 찾는다',()=>{
  const width=240,height=220,data=new Uint8ClampedArray(width*height*4).fill(255);
  function paint(r) {
    for(let y=0;y<height;y++) for(let x=0;x<width;x++){
      const u=(x-120)*.8+(y-110)*.6,v=(y-110)*.8-(x-120)*.6;
      let rgb=[242,228,231];
      if(Math.abs(u)<36&&Math.abs(v)<105) rgb=[174,173,180];
      if(Math.abs(u)<r&&Math.abs(v)<66) rgb=u>r*.8?[254,241,244]:[191,47,83];
      data.set(rgb,(y*width+x)*4);
    }
    return pigmentProfile({width,height,data});
  }
  const pigment=paint(15);
  assert.equal(pigment.color,'#bf2f53');
  assert.ok(pigment.aspect>3);
  assert.equal(suggestProduct('',{pigment}).id,'lipTint');
  assert.equal(pigment.repeated,false);
  assert.equal(paint(0),null);
  assert.equal(paint(65),null);
});

test('투명 립 제품을 별도로 추천하고 제목과 사진 정보를 조합한다',()=>{
  for(const text of ['립 틴트','아이시 글로우','Lip Gloss','Icy Glow','립글로스']){
    assert.equal(suggestProduct(text).id,'lipTint');
  }
  assert.equal(suggestProduct('스마트 워치',{pigment:{tube:true}}).id,'smartwatch');
  assert.equal(suggestProduct('',{pigment:{tube:true}}).id,'lipTint');
  assert.equal(composeCopy('PETAL STU.DIO','lipTint').name,'PETAL STUDIO');
  assert.equal(suggestProduct('수분 크림').id,'cosmetic');
});
test('투명 사각 틴트의 규격과 전용 촬영, 기존 용기 호환성',()=>{
  const project=makeStory(base,{id:'lipTint',items,brand,color:'#c75870'});
  assert.equal(project.product.id,'cosmetic');
  assert.equal(project.product.options.container,'tint');
  assert.equal(project.product.options.color,'#c75870');
  assert.deepEqual(decodeProject(encodeProject(project)),project);
  const film=compileFilm(project);
  const action=film.cuts.find(c=>c.id==='action');
  assert.ok(sampleFilm(film,action.endFrame-1).lift>.98);
  const feature=film.cuts.find(c=>c.id==='feature');
  assert.equal(feature.label,'팁 질감');
  assert.equal(sampleFilm(film,feature.startFrame).lift,1);
  assert.equal(film.profile.frameCount,2400);
  const jar=makeStory(project,{id:'cosmetic',items,brand});
  assert.deepEqual(jar.product.options,productOptions('cosmetic'));
  for(const bad of [{container:'wrong'},{relief:102},{widthMm:0},{depthMm:28}]){
    const p=structuredClone(project);
    Object.assign(p.product.options,bad);
    assert.ok(Array.isArray(parseProject(p)));
  }
});
