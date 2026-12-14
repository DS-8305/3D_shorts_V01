import * as T from 'three';
const vertexShader=`
varying vec2 uv0;
void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}
`;
export function pass(fragmentShader,uniforms,transparent=false){
 const mat=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,depthTest:false,depthWrite:false,transparent});
 const plane=new T.Mesh(new T.PlaneGeometry(2,2),mat);plane.frustumCulled=false;
 const scene=new T.Scene();scene.add(plane);return scene;
}
