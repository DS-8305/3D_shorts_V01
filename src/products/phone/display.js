import * as T from 'three';
import { fitPhoto } from '../../brand/photo.js';
import { print } from '../packaging/label.js';

export function displayPanel({brand},artwork) {
  const texture=print(960,2048,(g,text,w,h)=>{
    const sky=g.createLinearGradient(0,0,w,h);
    sky.addColorStop(0,'#040d22');
    sky.addColorStop(.5,'#184396');
    sky.addColorStop(1,'#090e23');
    g.fillStyle=sky;
    g.fillRect(0,0,w,h);
    if (artwork) return fitPhoto(g,artwork,{x:0,y:125,width:w,height:h-200});
    // Nested light trails drawn at native resolution, with a clear title area.
    for (let i=0;i<5;i++) {
      g.save();
      g.translate(470+i*46,1190+i*118);
      g.rotate(-.94);
      const edge=g.createLinearGradient(0,-400,0,280);
      edge.addColorStop(0,'#0b1628');
      edge.addColorStop(.44,'#1347af');
      edge.addColorStop(.76,i%2 ? '#4a7fff' : '#1fced9');
      edge.addColorStop(.96,brand.color);
      edge.addColorStop(1,'#fff');
      g.fillStyle=edge;
      g.beginPath(); g.ellipse(0,0,1010,278,0,0,2*Math.PI); g.fill();
      g.restore();
    }
    text(brand.name,367,115,784,'white',700);
    text(brand.wordmark,461,50,725,brand.color,600);
    g.fillStyle='white';
    g.fillRect(w*.36,h-54,w*.28,9);
  });
  const material=new T.ShaderMaterial({
    uniforms:{image:{value:texture},brightness:{value:0}},
    vertexShader:`
      varying vec2 st; varying vec3 p;
      void main(){
        st=uv;
        p=(modelViewMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 st; varying vec3 p;
      uniform float brightness;
      uniform sampler2D image;
      void main(){
        vec2 v=normalize(-p).xy;
        float streak=exp(-pow(abs((st.x+.34*st.y+v.x*3.-.26)*4.),2.));
        vec3 c=mix(vec3(.013,.02,.035),texture2D(image,st).rgb,brightness);
        gl_FragColor=vec4(c+vec3(.13,.16,.19)*streak,1.);
      }`,
  });
  return {texture,material};
}
