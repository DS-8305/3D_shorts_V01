import * as T from 'three';
import {timeSeconds} from '../shared/strap.js';

export function clockText(start,t) {
  const seconds=(timeSeconds(start)+Math.floor(t))%86400;
  return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60]
    .map(n=>String(n).padStart(2,'0')).join(':');
}

// Draw only when the visible second changes. Light ramps are evaluated per
// frame in the shader, and the rounded glass geometry clips the entire dial.
export function digitalFace(options,brand) {
  const canvas=document.createElement('canvas');
  canvas.width=960;
  canvas.height=Math.round(960*options.heightMm/options.widthMm);
  const texture=new T.CanvasTexture(canvas);
  texture.anisotropy=8;
  const g=canvas.getContext('2d');
  g.scale(1,canvas.height/1080);
  let last;
  const material=new T.ShaderMaterial({
    uniforms:{image:{value:texture},glow:{value:0}},
    vertexShader:`
      varying vec2 st;
      void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec2 st;
      uniform sampler2D image;
      uniform float glow;
      void main(){
        vec3 c=texture2D(image,st).rgb;
        float wake=smoothstep(.08,.98,1.96*glow-.66*length(st-.5));
        gl_FragColor=vec4(c*(.19+.81*wake),1.);
      }`,
  });
  const paint=(value,time)=>{
    g.fillStyle='#050b13';
    g.fillRect(0,0,960,1080);
    g.textAlign='center';
    function label(str,y,max,font,c) {
      g.font=font+'px Arial,"Malgun Gothic",sans-serif';
      g.fillStyle=c;g.fillText(str,480,y,max);
    }
    const accent=options.dialColor;
    label(brand.name,171,602,'bold 75',accent);
    if (options.face==='rings') {
      const progress=[.75,.52,.83],colors=[accent,'#ff7949','#99a6ff'];
      for (let i=0;i<3;i++) {
        const r=311-i*63;
        for (const track of [true,false]) {
          g.beginPath();g.lineWidth=50;g.lineCap='round';
          g.strokeStyle=colors[i]+(track?'31':'ff');
          const fill=progress[i]+(time%60)/900;
          g.arc(480,556,r,-Math.PI/2,Math.PI*(2*(track?1:fill)-.5));
          g.stroke();
        }
      }
      label(value.slice(0,5),572,286,'bold 111','#f8fbff');
      label(value.slice(6),646,108,'bold 54',accent);
    } else {
      const parts=value.split(':');
      label(parts[0],499,633,'bold 369',accent);
      label(parts[1],813,633,'bold 369','#edf5ff');
      g.save();g.translate(317,-.5);
      label(parts[2],805,110,'bold 63',accent);
      g.restore();
      for (let i=0;i<60;i++) {
        g.fillStyle=i<=time%60?accent:'#182432';
        g.fillRect(126+12*i,873,7,20);
      }
    }
    label(brand.wordmark,987,500,'bold 49','#b6c9db');
  };
  return {texture,material,update(t,glow){
    const value=clockText(options.startTime,t);
    if (last!==value) {
      paint(value,timeSeconds(value));
      texture.needsUpdate=true;
      last=value;
    }
    material.uniforms.glow.value=glow;
    return value;
  }};
}
