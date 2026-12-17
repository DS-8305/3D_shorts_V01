import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { gridSize,validSolid,unpackSurface } from '../../src/brand/solid.js';
import { solidGeometry } from '../../src/engine/solid-mesh.js';
import { cleanField,packSurface } from '../../tools/surface-nets.mjs';
import { reconstruct } from '../../tools/reconstruct.mjs';
import { durations,rates } from '../../src/project/profile.js';
import { compileFilm } from '../../src/direction/compile.js';
import { sampleFilm } from '../../src/direction/sample.js';
import { parseProject } from '../../src/project/schema.js';

function specimen(flat=false){
  const n=gridSize;
  const d=new Float32Array(n**3).fill(-1),rgb=new Uint8Array(d.length*3);
  for(let z=50;z<94;z++) for(let y=37;y<=107;y++) for(let x=50;x<94;x++){
    const i=x+y*n+z*n*n;
    d[i]=Math.min(32.2-Math.abs(y-72),flat?Math.min(5.2-Math.abs(z-72),18.2-Math.abs(x-72)):18.2-Math.hypot(x-72,z-72));
    rgb[3*i+(z>=72?0:2)]=220;
  }
  const speck=n*n+n+1;
  d[0]=d[speck]=1;
  cleanField(d,n);
  assert.ok(d[0]<0&&d[speck]<0);
  return packSurface(d,rgb);
}
const solid=specimen(),base=JSON.parse(readFileSync('examples/relief.json','utf8'));
const project=()=>{const p=structuredClone(base);p.story.relief.solid=solid;return p;};

test('AI 360° · 닫힌 표면, 바깥 방향과 앞뒤 RGB 보존',()=>{
  const {positions:p,colors,indices}=unpackSurface(solid);
  const edges=new Set();
  for(let i=0;i<indices.length;i++){
    const a=indices[i],b=indices[i%3===2?i-2:i+1];
    assert.ok(a!==b && a<p.length/3);
    assert.ok(!edges.has(a+'/'+b));
    edges.add(a+'/'+b);
  }
  for(const edge of edges) assert.ok(edges.has(edge.split('/').reverse().join('/')));
  for(let k=0;k<p.length;k+=3) {
    if(p[k+2]>80) assert.ok(colors[k]>.8 && colors[k+2]===0);
    if(p[k+2]<64) assert.ok(colors[k+2]>.8 && colors[k]===0);
  }
});

test('AI 360° · 같은 직사각형 사진도 추정한 깊이에 따라 평평한 제품과 회전체 구분',()=>{
  const image={width:52,height:92,data:new Uint8ClampedArray(52*92*4).fill(255)};
  for(const [shape,axial] of [[solid,true],[specimen(true),false]]){
    const geo=solidGeometry(image,{solid:shape,amount:60});
    assert.equal(geo.userData.axial,axial);
    const {position,normal,edgeColor}=geo.attributes;
    let front=0,back=0;
    for(let i=0;i<position.count;i++){
      assert.ok(Number.isFinite(normal.getZ(i)));
      if(normal.getZ(i)>.9 && edgeColor.getW(i)>.9) front++;
      if(normal.getZ(i)<-.9){
        assert.equal(edgeColor.getW(i),0);
        back++;
      }
      assert.ok(Math.hypot(position.getX(i),position.getZ(i))<=geo.userData.radius);
    }
    assert.ok(front>50&&back>50);
    geo.dispose();
  }
});

test('AI 360° · 손상된 셀, 열린 경계, 과대 입력과 잘못된 추론 요청을 차단',async()=>{
  const bytes=Buffer.from(solid.slice(4),'base64');
  const bad=Buffer.from(bytes);
  bad[9]^=1;
  for(const v of [null,'https://invalid','ts1.'+'A'.repeat(1900000),solid.slice(0,-4),
    'ts1.'+bytes.subarray(10).toString('base64'),'ts1.'+bad.toString('base64')]){
    assert.ok(!validSolid(v));
    const p=project();p.story.relief.solid=v;
    assert.ok(parseProject(p).some(e=>e.path==='story.relief.solid'));
  }
  assert.ok(validSolid(solid));
  await assert.rejects(reconstruct('x'),/RGB/);
  await assert.rejects(reconstruct(' '.repeat(1048576)),/RGB/);
});

test('AI 360° · 모든 길이와 프레임 레이트에서 한 바퀴를 같은 방향으로 재생',()=>{
  for(const duration of durations) for(const fps of rates){
    const p=project();
    p.output.fps=fps;p.direction.duration=duration;
    assert.ok(!Array.isArray(parseProject(p)));
    const film=compileFilm(p),c=film.cuts.find(c=>c.id==='action');
    assert.deepEqual(c.keys.map(k=>k.yaw),[0,90,180,270,360]);
    for(const key of c.keys) assert.equal(sampleFilm(film,key.frame).yaw,key.yaw);
    let angle=-1;
    for(let i=c.startFrame;i<c.endFrame;i++){
      const pose=sampleFilm(film,i);
      assert.ok(pose.yaw>angle&&pose.yaw<=360);
      angle=pose.yaw;
    }
    assert.equal(angle,360);
  }
});

test('AI 360° · 긴 포장재는 대각선 축을 보존하고 회전 중 화면 범위를 지킨다',()=>{
  const width=180,height=180,data=new Uint8ClampedArray(width*height*4);
  const theta=.34,s=Math.sin(theta),c=Math.cos(theta);
  for(let y=0;y<height;y++) for(let x=0;x<width;x++){
    const a=x-90,b=90-y;
    if(Math.abs(a*c-b*s)<26 && Math.abs(a*s+b*c)<76) data.set([155,52,99,255],(x+y*width)*4);
  }
  const geo=solidGeometry({width,height,data},{solid,amount:60,finish:'glass'});
  const {axis,radius,halfHeight}=geo.userData;
  assert.ok(axis && Math.abs(axis.x-s)<.02 && Math.abs(axis.y-c)<.02);
  const p=geo.attributes.position;
  for(let i=0;i<p.count;i+=53){
    const h=axis.x*p.getX(i)+axis.y*p.getY(i);
    const u=axis.y*p.getX(i)-axis.x*p.getY(i);
    for(let a=0;a<6.29;a+=.21){
      const v=u*Math.cos(a)+p.getZ(i)*Math.sin(a);
      assert.ok(Math.abs(axis.x*h+axis.y*v)<=radius+1e-6);
      assert.ok(Math.abs(axis.y*h-axis.x*v)<=halfHeight+1e-6);
    }
  }
  geo.dispose();
});
