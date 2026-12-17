import { hasTurnModels,modelBytes } from './vision-models.mjs';

// Fixed-size RGB from the local canvas. No image codecs, file paths or URLs
// from a project are passed to the native runtime.
const size=1024;
let loading;
async function open() {
  const ort=await import('onnxruntime-node');
  const options={intraOpNumThreads:4,interOpNumThreads:1,executionProviders:['cpu'],logSeverityLevel:3};
  const create=bytes=>ort.InferenceSession.create(bytes,options);
  const [a,b]=await Promise.all(['birefnet-lite','depth-small'].map(name=>modelBytes(name)));
  return {ort,mask:await create(a),depth:await create(b)};
}

function tensor(ort,bytes,side) {
  const plane=side*side,input=new Float32Array(plane*3);
  const means=[.485,.456,.406],sd=[.229,.224,.225];
  const peak=255;
  for(let y=0;y<side;y++) for(let x=0;x<side;x++){
    const p=3*(Math.floor((y+.5)*size/side)*size+Math.floor((x+.5)*size/side));
    for(let c=0;c<3;c++) input[c*plane+y*side+x]=(bytes[p+c]/peak-means[c])/sd[c];
  }
  return new ort.Tensor('float32',input,[1,3,side,side]);
}

async function predict(net,input) {
  const key=net.outputNames[0];
  const data=(await net.run({[net.inputNames[0]]:input},[key]))[key].data;
  if(data.length===size*size) {
    const prob=Buffer.alloc(data.length);
    for(let i=0;i<data.length;i++) prob[i]=Math.round(255/(1+Math.exp(-data[i])));
    return prob.toString('base64');
  }
  let min=Infinity,max=-Infinity;
  for(const v of data) {min=Math.min(min,v);max=Math.max(max,v);}
  const out=Buffer.alloc(data.length);
  if(max>min+1e-5) for(let i=0;i<data.length;i++) out[i]=Math.round(255*(data[i]-min)/(max-min));
  return out.toString('base64');
}

export async function analyzeView(rgb) {
  if(typeof rgb!=='string'||rgb.length!==size*size*4||!/^[a-zA-Z0-9+/]+$/.test(rgb)) throw TypeError('RGB 사진 크기를 확인하세요.');
  const bytes=Buffer.from(rgb,'base64');
  loading??=open().catch(e=>{loading=undefined;throw e;});
  const {ort,mask,depth}=await loading;
  const matte=await predict(mask,tensor(ort,bytes,size));
  const range=await predict(depth,tensor(ort,bytes,518));
  return {matte,range,turn:await hasTurnModels()};
}
