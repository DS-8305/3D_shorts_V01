import * as T from 'three';
import { seedFor } from '../../project/seed.js';

export function dropLayout(seed,quality) {
  let state=seedFor(seed,'condensation');
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const spots=[];
  const count=quality==='preview'?96:314;
  while (spots.length<count) {
    const u=rand(),v=.119+rand()*.753;
    if (Math.abs(u-.5)<.154 && v>.575) continue;
    spots.push({u,v,radius:.006+.023*rand()**3});
  }
  return spots;
}

export function addDrops(root,r,h,spots) {
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec3 n,v;
      void main(){
        mat3 local=mat3(instanceMatrix);
        vec3 scale=vec3(dot(local[0],local[0]),dot(local[1],local[1]),dot(local[2],local[2]));
        n=normalMatrix*local*(normal/scale);
        vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
        v=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 n,v;
      void main(){
        vec3 N=normalize(n),V=normalize(v);
        vec3 r=reflect(-V,N);
        float edge=pow(1.-clamp(dot(N,V),0.,1.),2.);
        float spec=pow(max(0.,dot(r,normalize(vec3(-.47,.68,.56)))),9.);
        float glow=pow(max(0.,dot(r,normalize(vec3(.32,-.8,.49)))),4.);
        gl_FragColor=vec4(vec3(.96,.99,1.)*(spec+.76*glow+edge),.20+.56*spec+.12*edge);
      }`,
  });
  const drops=new T.InstancedMesh(new T.SphereGeometry(1,12,8),mat,spots.length);
  const pose=new T.Object3D();
  spots.forEach(({u,v,radius},i)=>{
    const a=(u-.5)*2*Math.PI;
    pose.position.set(r*Math.sin(a),v*h,r*Math.cos(a));
    pose.rotation.y=a;
    pose.scale.set(1,1.19,.58).multiplyScalar(radius*r);
    pose.updateMatrix();
    drops.setMatrixAt(i,pose.matrix);
  });
  root.add(drops);
  return drops;
}
