import { createHash } from 'node:crypto';
import { mkdir,readFile,writeFile } from 'node:fs/promises';

const dir=new URL('../models/',import.meta.url);
export const models={
  'birefnet-lite':{
    url:'https://huggingface.co/onnx-community/BiRefNet_lite-ONNX/resolve/de15b22ba131738a16dff04aab8bdf8dc32e3ac1/onnx/model_fp16.onnx',
    hash:'d39b897ceb16ae654c1731f3dba0cf9b368d9cae74b5a57459b455cc8bfec402',
  },
  'depth-small':{
    url:'https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/4472b7362082ad9968fee890ca0f1e5aca36b93d/onnx/model_quantized.onnx',
    hash:'fcf51f1b230362b28690bb9d1809bf0431f29cad20534e3f589bd7285547f20d',
  },
};

// Loading a photograph or a saved project must never initiate a download.
export async function modelBytes(name,install=false) {
  const file=new URL(name+'.onnx',dir);
  const {url,hash}=models[name];
  let bytes,downloaded=false;
  try { bytes=await readFile(file); }
  catch(e) {
    if(e.code!=='ENOENT'||!install) throw e;
    const res=await fetch(url,{signal:AbortSignal.timeout(180000)});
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
