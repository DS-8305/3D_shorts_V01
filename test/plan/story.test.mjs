import {test} from 'node:test';
import { soundEvents } from '../../src/audio/events.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import { detectSubject,removeBackground } from '../../src/brand/subject.js';
import { suggestProduct,composeCopy,makeStory } from '../../src/editor/recommend.js';
import { parseProject } from '../../src/project/schema.js';
import { compileFilm } from '../../src/direction/compile.js';
import { switchProduct } from '../../src/editor/options.js';
import { encodeProject,decodeProject } from '../../src/project/codec.js';
import { jobKey } from '../../src/batch/identity.mjs';
import { readText } from '../../tools/read-text.mjs';

function sample(w,h,left,top,width,height) {
  const data=new Uint8ClampedArray(w*h*4).fill(255);
  for(let y=top;y<top+height;y++) for(let x=left;x<left+width;x++) data.set([35,105,178,255],(y*w+x)*4);
  return {data,width:w,height:h};
}
const can=JSON.parse(readFileSync('fixtures/projects/can.json'));
const shots=['can','phone'].map(id=>JSON.parse(readFileSync('examples/photo-'+id+'.json')).photo.src);

test('가장자리 배경은 사라지고 제품 안의 같은 색과 원본은 보존된다',()=>{
  const image=sample(120,160,30,20,60,120);
  image.data.set([255,255,255,255],(80*120+60)*4);
  const found=detectSubject(image);
  assert.equal(found.ok,true);
  assert.equal(found.box.width,60);
  const pixels=removeBackground(image,found);
  assert.equal(pixels[3],0);
  assert.equal(pixels[(80*120+60)*4+3],255);
  assert.equal(image.data[3],255);
  assert.equal(detectSubject(sample(50,50,0,0,50,50)).ok,false);
  assert.equal(suggestProduct('',found).id,'can');
});
test('설명과 윤곽을 함께 해석하고 광고 문구에 추측한 사양을 쓰지 않는다',()=>{
  for(const [label,id] of [['수분 크림','cosmetic'],['무선 이어버드','earbuds'],['노트북','macbook'],
    ['스마트 워치','smartwatch'],['아날로그 시계','watch'],['오 드 퍼퓸','perfume'],
    ['스마트폰','phone'],['스니커즈','sneaker'],['유자 스파클링','can'],['전기차','car']]){
    assert.equal(suggestProduct(label).id,id);
  }
  const copy=composeCopy('MORU\n유자 스파클링\nYUZU\n330ml\n최저가 99% 할인\n무료배송','can');
  assert.equal(copy.productName,'유자 스파클링');
  assert.match(copy.tagline,/유자|330/);
  assert.doesNotMatch(JSON.stringify(copy),/할인|99%|무료배송/);
  assert.equal(suggestProduct('').id,null);
});
test('20초 120fps 프로젝트의 사진과 순서가 복원되고 다른 상품에 섞이지 않는다',()=>{
  for (const count of [1,2,3,4,5,6]){
    const items=Array.from({length:count},(_,i)=>({src:shots[i%2],caption:'사진 '+(i+1)}));
    const p=makeStory(can,{id:'phone',items,brand:composeCopy('MORU\n프리즘 스마트폰','phone'),color:'#abcdef'});
    assert.deepEqual(decodeProject(encodeProject(p)),p);
    assert.equal(p.output.aspect,'9:16');
    assert.equal(p.product.id,'phone');
    assert.equal(p.product.options.color,'#abcdef');
    assert.equal(p.direction.duration,20);
    const film=compileFilm(p);
    assert.equal(film.profile.frameCount,2400);
    assert.deepEqual([...new Set(film.photos.map(s=>s.index))].sort(),items.map((_,i)=>i));
    assert.equal(switchProduct(p,'can').story,undefined);
    if(count===2) assert.notEqual(jobKey(p),jobKey({...p,story:{...p.story,items:items.toReversed()}}));
    for(const bad of [[],Array(7).fill(items[0]),[{src:'https://example.org',caption:'a'}],[{...items[0],caption:'a'.repeat(180)}]]){
      assert.ok(Array.isArray(parseProject({...p,story:{...p.story,items:bad}})));
    }
  }
});
test('글자 인식은 외부 주소를 입력으로 사용하지 않는다',async()=>{
  await assert.rejects(readText('https://example.org/image.png'));
});

test('사진만 사용할 때 모든 프레임을 덮고 제품별 작동음이 사라진다',()=>{
  const brand=composeCopy('PICK\n스마트워치','smartwatch');
  for(const duration of [5,10,15,20,30]){
    for(const n of [1,2,4,6]){
      const items=Array.from({length:n},(_,i)=>({src:shots[i%2],caption:''}));
      const p=makeStory(can,{id:'macbook',brand,items,photosOnly:true});
      p.direction.duration=duration;
      const film=compileFilm(p);
      let position=0;
      for(const shot of film.photos){
        assert.equal(shot.startFrame,position);
        assert.ok(shot.endFrame>position);
        position=shot.endFrame;
      }
      assert.equal(position,film.profile.frameCount);
      assert.deepEqual([...new Set(soundEvents(film).map(e=>e.type))],['cut','title']);
    }
  }
});
test('다시 편집할 때 같은 모델의 수동 치수를 보존한다',()=>{
  const options={id:'can',items:[{src:shots[0],caption:''}],brand:can.brand};
  const p=makeStory(can,options);
  p.product.options.heightMm=122;
  assert.equal(makeStory(p,options).product.options.heightMm,122);
});

test('한 쌍의 제품 윤곽과 화면 시각 등 상품명 외의 단서도 사용한다',()=>{
  const img=sample(180,140,20,15,47,100);
  for(let y=20;y<118;y++) for(let x=107;x<156;x++) img.data.set([40,90,150,255],(y*180+x)*4);
  const found=detectSubject(img);
  assert.equal(found.box.x,20);
  assert.equal(found.box.width,136);
  const pixels=removeBackground(img,found);
  assert.equal(pixels[(60*180+125)*4+3],255);
  assert.equal(pixels[(60*180+90)*4+3],0);
  for(const [text,id] of [['휴대용 폰','phone'],['미니 워치\n12:34','smartwatch'],['에어 러너','sneaker'],['쿠폰',null],['블루투스 이어폰','earbuds']]){
    assert.equal(suggestProduct(text).id,id);
  }
  assert.equal(suggestProduct('',{ok:true,stripes:Array(10).fill(.67),ratio:2.3,occupancy:.67}).id,'car');
});
