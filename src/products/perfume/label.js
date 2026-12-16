import * as T from 'three';
import { mesh } from '../../engine/geometry.js';
import { fitPhoto } from '../../brand/photo.js';
import { print } from '../packaging/label.js';

export function fragranceLabel(root,brand,{radius,h},artwork) {
  const texture=print(1024,630,(g,text,w,height)=>{
    g.fillStyle='#fff7e7';
    g.fillRect(0,0,w,height);
    g.strokeStyle='#ae7b41';
    for (const d of [20,34]) {g.lineWidth=d===20?5:2; g.strokeRect(d,d,w-2*d,height-2*d);}
    if (artwork) return fitPhoto(g,artwork,{x:54,y:54,width:w-108,height:height-108});
    text(brand.wordmark,155,52,805,'#86613b',500);
    text(brand.name,335,164,859,'#241617',400,'Georgia');
    g.fillStyle='#b17e49'; g.fillRect(430,389,164,4);
    text(brand.productName,512,66,760,'#36201e',500);
  });
  const material=new T.ShaderMaterial({
    uniforms:{paper:{value:texture},sweep:{value:0}},
    vertexShader:`
      varying vec2 st;
      void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec2 st;
      uniform sampler2D paper;
      uniform float sweep;
      void main(){
        vec3 p=texture2D(paper,st).rgb;
        float d=st.x+.34*st.y+ .37-2.1*sweep;
        float glow=exp(-d*d*52.);
        gl_FragColor=vec4(p*(.97-.47*(st.x-.5)*(st.x-.5))+vec3(1.,.86,.54)*glow*.22,1.);
      }`,
  });
  const r=radius+.013,span=Math.min(1.85,.37*h/r/.61);
  const geometry=new T.CylinderGeometry(r,r,Math.min(.37*h,r*span*.61),80,1,true,-span/2,span);
  return {label:mesh(root,geometry,material,0,.359*h,0),texture};
}
