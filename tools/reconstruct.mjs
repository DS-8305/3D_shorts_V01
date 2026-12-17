import { modelBytes } from './vision-models.mjs';
import { packSurface,cleanField } from './surface-nets.mjs';
import { gridSize } from '../src/brand/solid.js';

// The image never leaves the loopback service. Models are pinned by SHA-256.
// Only one request at a time shares these CPU sessions with the editor.
let loading;
async function open(){
  const ort=await import('onnxruntime-node');
  const options={intraOpNumThreads:4,interOpNumThreads:1,executionProviders:['cpu'],logSeverityLevel:3};
  const load=async part=>ort.InferenceSession.create(await modelBytes('triposr-'+part),options);
  return {ort,decoder:await load('decoder'),encoder:await load('encoder')};
}

const side=512;
export async function reconstruct(rgb,cancelled=()=>false){
  if(typeof rgb!=='string'||rgb.length!==side*side*4||!/^[A-Za-z0-9+/]+$/.test(rgb)) throw TypeError('RGB 사진 크기를 확인하세요.');
  const raw=Buffer.from(rgb,'base64'),area=side**2,px=new Float32Array(area*3);
  for(let i=0;i<area;i++) for(let c=0;c<3;c++) px[i+area*c]=raw[3*i+c]/255;
  loading??=open().catch(e=>{loading=undefined;throw e;});
  const {ort,encoder,decoder}=await loading;
  if(cancelled()) throw Error('cancelled');
  const {scene_codes}=await encoder.run({image:new ort.Tensor('float32',px,[1,3,side,side])});
  return {solid:await surface(ort,decoder,scene_codes,cancelled)};
}

// TripoSR uses +X towards the reference camera, +Z up. Convert the volume
// to right-handed Three.js coordinates before extracting any triangles.
export async function surface(ort,decoder,scene_codes,cancelled=()=>false){
  async function sample(n,start,span){
    const count=n**3,k=span/(n-1),distance=new Float32Array(count),rgb=new Uint8ClampedArray(3*count);
    const step=32768,points=new Float32Array(step*3);
    for(let a=0;a<count;a+=step){
      if(cancelled()) throw Error('cancelled');
      const len=Math.min(step,count-a);
      for(let i=0;i<len;i++){
        const j=a+i;
        points[3*i]=start[2]+Math.floor(j/(n*n))*k;
        points[3*i+1]=start[0]+(j%n)*k;
        points[3*i+2]=start[1]+(Math.floor(j/n)%n)*k;
      }
      const p=new ort.Tensor('float32',points.subarray(0,len*3),[1,len,3]);
      const {density,color}=await decoder.run({scene_codes,points:p});
      const values=density.data,colors=color.data;
      for(let i=0;i<len;i++){
        const d=values[i];
        if(!Number.isFinite(d)) throw Error('invalid field');
        distance[a+i]=Math.log(Math.max(.001,d)/25);
        for(let c=0;c<3;c++) rgb[3*(a+i)+c]=colors[3*i+c]*255;
      }
      p.dispose();density.dispose();color.dispose();
    }
    const box=cleanField(distance,n);
    return {distance,rgb,box};
  }
  // Fit the high-resolution query to occupied space, excluding small
  // detached specks. Keep the same metric along all three axes.
  const n=48,r=.87,step=2*r/(n-1);
  const {box:{min,max}}=await sample(n,[-r,-r,-r],2*r);
  const span=Math.min(2*r,(Math.max(...max.map((v,i)=>v-min[i]))+5)*step);
  const start=min.map((v,i)=>Math.max(-r,Math.min(r-span,(v+max[i])*step/2-r-span/2)));
  const {distance,rgb}=await sample(gridSize,start,span);
  return packSurface(distance,rgb);
}
