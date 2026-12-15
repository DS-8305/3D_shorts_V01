import * as T from 'three';

// Each studio owns its uniforms and textures, even with multiple WebGL canvases.
export function createSurface() {
  return {
    keyLight: { value:0 }, lightTint:{value:new T.Vector3(1,1,1)},
    t: { value: 0 }, light: { value: 0 }, desk: { value: 0 }, open: { value: 0 },
    mirror: { value: 0 }, section: { value: 0 }, viewport: { value: new T.Vector2() },
    legends: { value: null }, grainMap: { value: finishMap() },
    emission: { value: null }, keyMirror: { value: null },
    finish: { value: new T.Vector3(1, 1, 1) }, modelScale: { value: new T.Vector3(1, 1, 1) },
  };
}

export const vert=`
varying vec3 P,N; varying vec2 st;
uniform vec3 modelScale;
void main(){
 st=uv;
 P=(modelMatrix*vec4(position,1.)).xyz;
 N=mat3(modelMatrix)*(normal/(modelScale*modelScale));
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 P/=modelScale;
}`;
export const common=`
varying vec3 P,N; varying vec2 st;
uniform float t,light,desk,open,mirror,section;
float sat(float a){return clamp(a,0.,1.);}
float sq(float a){return a*a;}
float gauss(float x,float w){return exp(-sq(x/w));}
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float noise(vec2 p){vec3 r=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));r+=dot(r,r.yzx+33.33);return fract((r.x+r.y)*r.z);}
float stripe(float x,float a,float b){return smoothstep(a,b,abs(x));}
`;
// Mipmapped, object-space grain. R represents fine anodising, G the
// elongated brushing. UVs remain attached to the metal during the hinge move.
export function finishMap(){
 const size=512,data=new Uint8Array(size*size*4);
 let seed=237715;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed>>>24};
 for(let j=0;j<size;j++){
   const bias=random();
   for(let i=0;i<size;i++){
     const index=4*(j*size+i);
     data[index]=random();data[index+1]=.63*bias+.37*random();
     data[index+2]=random();data[index+3]=255;
   }
 }
 const tex=new T.DataTexture(data,size,size);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
 tex.generateMipmaps=true;tex.anisotropy=4;tex.needsUpdate=true;
 return tex;
}
