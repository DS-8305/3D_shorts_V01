import { createHash } from 'node:crypto';
import { access,mkdir,readFile,writeFile } from 'node:fs/promises';

const dir=new URL('../models/',import.meta.url);
const tripo='https://huggingface.co/fernandotonon/QtMeshEditor-triposr-onnx/resolve/01b2f1add36601f964a89fd8a3159919ced4aa40/';
export const models={
  'triposr-encoder':{
    url:tripo+'triposr_encoder_int8.onnx',
    hash:'0439dd35121fde195e73f93b0d81113be67ef9c1caa1db6498ae6c16e12fe089',
  },
  'triposr-decoder':{
    url:tripo+'triposr_decoder.onnx',
    hash:'68ab06fb5ed4646c6dc15293ec83de62ba11d50294030795e860bea96cd81706',
  },
  'birefnet-lite':{
    url:'https://huggingface.co/onnx-community/BiRefNet_lite-ONNX/resolve/de15b22ba131738a16dff04aab8bdf8dc32e3ac1/onnx/model_fp16.onnx',
    hash:'d39b897ceb16ae654c1731f3dba0cf9b368d9cae74b5a57459b455cc8bfec402',
  },
  'depth-small':{
    url:'https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/4472b7362082ad9968fee890ca0f1e5aca36b93d/onnx/model_quantized.onnx',
    hash:'fcf51f1b230362b28690bb9d1809bf0431f29cad20534e3f589bd7285547f20d',
  },
};

// Do not enable the extra inference pass by default on older installations.
// modelBytes still verifies the full SHA-256 before opening each session.
export async function hasTurnModels(){
  const names=['triposr-encoder','triposr-decoder'];
  try {await Promise.all(names.map(name=>access(new URL(name+'.onnx',dir))));return true;}
  catch {return false;}
}

// Loading a photograph or a saved project must never initiate a download.
export async function modelBytes(name,install=false) {
  const file=new URL(name+'.onnx',dir);
  const {url,hash}=models[name];
  let bytes,downloaded=false;
  try { bytes=await readFile(file); }
  catch(e) {
    if(e.code!=='ENOENT'||!install) throw e;
    const res=await fetch(url,{signal:AbortSignal.timeout(600000)});
    if(!res.ok) throw Error(name+' HTTP '+res.status);
    bytes=Buffer.from(await res.arrayBuffer());
    downloaded=true;
  }
  if(createHash('sha256').update(bytes).digest('hex')!==hash) throw Error(name+' SHA-256 오류');
  if(downloaded) await writeFile(file,bytes,{flag:'wx'});
  return bytes;
}
if(import.meta.main) {
  await mkdir(dir,{recursive:true});
  for(const name of Object.keys(models)) console.log(name,(await modelBytes(name,true)).length,'SHA-256 OK');
}
