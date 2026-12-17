import { gridSize,maxCells } from '../src/brand/solid.js';

// Remove detached noise in density space, retaining separate product parts
// and through holes. The empty border ensures every sign change has 4 cells.
export function cleanField(field,n){
  const queue=new Uint32Array(field.length),seen=new Uint8Array(field.length);
  const strides=[1,-1,n,-n,n*n,-n*n];
  let size=0;
  for(let i=0;i<field.length;i++) {
    const x=i%n,y=Math.floor(i/n)%n,z=Math.floor(i/(n*n));
    if(!x||!y||!z||x===n-1||y===n-1||z===n-1) field[i]=-10;
    if(field[i]>0) size++;
  }
  const min=[n,n,n],max=[0,0,0];
  for(let i=0;i<field.length;i++) {
    if(field[i]<=0||seen[i]) continue;
    queue[0]=i;seen[i]=1;
    let count=1;
    for(let j=0;j<count;j++) for(const step of strides) {
      const b=queue[j]+step;
      if(!seen[b] && field[b]>0){queue[count++]=b;seen[b]=1;}
    }
    if(count<Math.max(6,size*.0015)){
      for(let j=0;j<count;j++) field[queue[j]]=-1;
      continue;
    }
    for(let j=0;j<count;j++) {
      let a=queue[j];
      for(let k=0;k<3;k++){
        min[k]=Math.min(min[k],a%n);max[k]=Math.max(max[k],a%n);
        a=Math.floor(a/n);
      }
    }
  }
  if(max.some((v,i)=>v-min[i]<2)) throw Error('empty shape');
  return {min,max};
}

// One dual vertex per straddling cube. Average edge intersections with
// interpolated neural RGB. Winding and connectivity follow from corner signs.
const n=gridSize;
const corners=[0,1,n,n+1,n*n,n*n+1,n*n+n,n*n+n+1];
const edges=[];
for(let a=0;a<8;a++) for(const bit of [1,2,4]) if(!(a&bit)) edges.push([a,a+bit]);

export function packSurface(field,rgb){
  if(field.length!==n**3||rgb.length!==field.length*3) throw Error('invalid volume');
  const bytes=Buffer.alloc(maxCells*10);
  let at=0;
  for(let z=0;z<n-1;z++) for(let y=0;y<n-1;y++) for(let x=0;x<n-1;x++){
    const i=x+y*n+z*n*n;
    let mask=0;
    for(let a=0;a<8;a++) if(field[i+corners[a]]>0) mask|=1<<a;
    if(mask===0||mask===255) continue;
    if(at>=bytes.length) throw Error('surface too complex');
    let count=0,u=0,v=0,w=0,r=0,g=0,b=0;
    for(const [a,d] of edges) {
      if(!(((mask>>a)^(mask>>d))&1)) continue;
      const p=i+corners[a],q=i+corners[d],t=field[p]/(field[p]-field[q]),s=1-t;
      u+=s*(a&1)+t*(d&1);
      v+=s*((a>>1)&1)+t*((d>>1)&1);
      w+=s*(a>>2)+t*(d>>2);
      r+=s*rgb[p*3]+t*rgb[q*3];
      g+=s*rgb[p*3+1]+t*rgb[q*3+1];
      b+=s*rgb[p*3+2]+t*rgb[q*3+2];
      count++;
    }
    bytes.writeUIntLE(i,at,3);
    bytes[at+3]=Math.round(255*u/count);
    bytes[at+4]=Math.round(255*v/count);
    bytes[at+5]=Math.round(255*w/count);
    bytes[at+6]=Math.round(r/count);
    bytes[at+7]=Math.round(g/count);
    bytes[at+8]=Math.round(b/count);
    bytes[at+9]=mask;
    at+=10;
  }
  if(at<800) throw Error('empty shape');
  return 'ts1.'+bytes.subarray(0,at).toString('base64');
}
