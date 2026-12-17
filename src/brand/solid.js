// ts1. stores 10 bytes per surface cell. No executable content, external
// buffers or arbitrary face indices are accepted from a saved project.
export const gridSize=144,maxCells=140000;
const n=gridSize,strides=[1,n,n*n];
const id=(bytes,i)=>bytes[i]+bytes[i+1]*256+bytes[i+2]*65536;
const fail=()=>{throw Error('360° 모델이 손상되었습니다. 사진을 다시 분석하세요.');};

export function readSurface(value){
  if(typeof value!=='string'||!value.startsWith('ts1.')||value.length>4+4*Math.ceil(maxCells*10/3)) fail();
  const body=value.slice(4);
  if(body.length%4||!/^[a-zA-Z0-9+/]+={0,2}$/.test(body)) fail();
  const text=atob(body),size=text.length/10;
  if(!Number.isInteger(size)||size<80||size>maxCells) fail();
  const bytes=new Uint8Array(text.length),lookup=new Uint32Array(n**3);
  for(let i=0;i<text.length;i++) bytes[i]=text.charCodeAt(i);
  let last=-1;
  for(let i=0;i<size;i++){
    const p=id(bytes,i*10),mask=bytes[i*10+9];
    if(!mask||mask===255||p<=last||p>=n**3) fail();
    lookup[p]=i+1;
    last=p;
  }
  // Adjacent cells must agree on their four shared corners. A mixed face
  // cannot terminate in empty space. No solid sample may touch the boundary.
  const lanes=[85,51,15];
  let faces=0;
  for(let i=0;i<size;i++){
    const p=id(bytes,i*10),mask=bytes[i*10+9];
    for(let a=0;a<3;a++){
      const step=strides[a],axis=Math.floor(p/step)%n;
      if(axis>=n-1) fail();
      const lo=mask&lanes[a],hi=(mask>>(1<<a))&lanes[a];
      const prev=axis?lookup[p-step]:0,next=axis<n-2?lookup[p+step]:0;
      if(!prev && lo && (lo!==lanes[a]||!axis)) fail();
      if(next ? hi!==(bytes[next*10-1]&lanes[a]) : hi && (hi!==lanes[a]||axis===n-2)) fail();
      if((lo^hi)&1) faces++;
    }
  }
  if(!faces) fail();
  return {size,faces,bytes,lookup};
}

let verified;
export function validSolid(value){
  if(typeof value!=='string') return false;
  if(value===verified) return true;
  try {readSurface(value);verified=value;return true;} catch {return false;}
}

export function unpackSurface(value){
  const {size,faces,bytes,lookup}=readSurface(value);
  const positions=new Float32Array(size*3),colors=new Float32Array(size*3);
  const indices=new Uint32Array(faces*6);
  let j=0;
  for(let i=0;i<size;i++){
    const p=id(bytes,i*10),mask=bytes[i*10+9];
    for(let a=0;a<3;a++){
      positions[3*i+a]=Math.floor(p/strides[a])%n+bytes[10*i+3+a]/255;
      colors[3*i+a]=bytes[10*i+6+a]/255;
      if(!((mask^(mask>>(1<<a)))&1)) continue;
      const u=strides[(a+1)%3],v=strides[(a+2)%3];
      const b=lookup[p-u]-1,c=lookup[p-u-v]-1,d=lookup[p-v]-1;
      if(Math.min(b,c,d)<0) fail();
      indices[j++]=i;indices[j++]=mask&1?b:d;indices[j++]=c;
      indices[j++]=i;indices[j++]=c;indices[j++]=mask&1?d:b;
    }
  }
  return {positions,colors,indices};
}
