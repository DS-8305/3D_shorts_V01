import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { pass } from './pass.js';
import { disposeTree } from './context.js';
import { photoImage } from '../brand/photo-image.js';
import { photoBox } from '../brand/photo.js';

const studioLight=`
varying vec2 uv0;
uniform vec3 color;
uniform vec2 offset;
uniform float light;uniform float floorY;uniform float portrait;
void main(){
  vec2 p=uv0-offset;
  float glow=exp(-dot(p,p)*6.);
  vec3 base=mix(vec3(.048,.06,.09),vec3(.94,.945,.96),light);
  vec3 film=mix(base,color,.14+.22*glow);
  film+=mix(.1,-.05,light)*glow;
  vec2 d=vec2(p.x*4.,(uv0.y-1.+floorY)*38.);
  film*=1.-.42*exp(-dot(d,d));
  if(portrait>.5){
    film=mix(vec3(.978,.934,.947),vec3(.642,.523,.611),smoothstep(.05,.98,uv0.y));
    film+=.071*exp(-dot(p,p)*7.)-.05*exp(-dot(d,d));
  }
  gl_FragColor=vec4(film,1.);
}`;
const lettering=`
varying vec2 uv0;uniform sampler2D ink;
void main(){gl_FragColor=texture2D(ink,uv0);}`;

function typeset(canvas,brand,caption,index,count,light,portrait) {
  const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  const wide=w/h>1.35,unit=Math.min(w,h)/1080;
  g.clearRect(0,0,w,h);
  g.textAlign=wide?'left':'center';
  g.textBaseline='middle';
  const x=w*(wide ? .075:.5),width=w*(wide ? .35:.85);
  function line(value,y,size,weight,alpha=1){
    g.fillStyle=light?'#131927':'#ffffff';
    g.globalAlpha=alpha;
    const font=px=>weight+' '+px+'px "Segoe UI", "Malgun Gothic", sans-serif';
    g.font=font(size*unit);
    const ratio=width/Math.max(1,g.measureText(value).width);
    if(ratio<1) g.font=font(Math.max(12,size*unit*ratio));
    g.fillText(value,x,h*y,width);
  }
  if(portrait){
    line(brand.name,.776,33,500,.72);
    line(brand.productName,.841,79,600);
    if(caption && caption!==brand.productName) line(caption,.902,40,500,.88);
    return;
  }
  line(brand.name,wide ? .34:.074,36,600,.76);
  line(brand.productName,wide ? .45:.147,78,700);
  if(caption) line(caption,wide ? .55:.214,40,500,.94);
  const gap=12*unit,bar=Math.min(75*unit,width/count-gap);
  const start=wide?x:x-(count*(bar+gap)-gap)/2;
  for(let i=0;i<count;i++){
    g.globalAlpha=i===index?1:.26;
    g.fillStyle=light?'#162137':'#fff';
    g.fillRect(start+i*(bar+gap),h*(wide ? .66:.93),bar,5*unit);
  }
  g.globalAlpha=1;
}

// The photo stays on a rigid surface with a separate bevel, backing and studio
// lights. Camera perspective and time are evaluated directly from the frame.
export function createPhotoSet(project,film) {
  const {items}=project.story;
  const {width,height}=film.profile,aspect=width/height,wide=aspect>1.35;
  const portrait=film.product.tint && aspect<.75;
  const light=portrait || film.look.background==='white',h=10,w=h*aspect;
  const cx=wide ? .712:.5,cy=wide ? .5:portrait ? .369:.569;
  const stage=new T.Scene(),camera=new T.PerspectiveCamera(32,aspect,.1,80);
  const distance=5/Math.tan(16*Math.PI/180);
  camera.position.z=distance;
  const bg=pass(studioLight,{
    portrait:{value:Number(!!portrait)},floorY:{value:.88},color:{value:new T.Color(project.product.options.color).convertLinearToSRGB()},
    offset:{value:new T.Vector2(cx,1-cy)},light:{value:light?1:0},
  });
  const canvas=document.createElement('canvas');
  const k=Math.min(1,1440/Math.min(width,height));
  canvas.width=Math.round(width*k);
  canvas.height=Math.round(height*k);
  const ink=new T.CanvasTexture(canvas);
  const text=pass(lettering,{ink:{value:ink}},true);
  const rim=new T.MeshStandardMaterial({color:0xd5dbe5,metalness:.56,roughness:.32});
  const paper=new T.MeshStandardMaterial({color:light?0xf7f7f7:0x222630,roughness:.52});
  const key=new T.DirectionalLight(0xfff4e9,2.45);
  key.position.set(-3,6,4);
  const edge=new T.DirectionalLight(0xd5ebff,3.5);
  edge.position.set(3,3,-2);
  stage.add(key,edge,new T.HemisphereLight(0xfafafa,0x888699,1.42));
  const panels=items.map(item=>{
    const image=photoImage(item);
    const tex=new T.Texture(image);
    tex.colorSpace=T.SRGBColorSpace;
    tex.anisotropy=4;
    tex.needsUpdate=true;
    const box=photoBox({x:0,y:0,width:w*(wide ? .426:portrait ? 1.023:.816),height:h*(wide ? .716:portrait ? .726:.548)},image.width,image.height);
    const panel=new T.Group(),a=box.width,b=box.height;
    const frame=new T.Mesh(new RoundedBoxGeometry(a+.17,b+.17,.099,3,.045),rim);
    const card=new T.Mesh(new RoundedBoxGeometry(a+.137,b+.137,.061,3,.029),paper);
    card.position.z=.038;
    const print=new T.Mesh(new T.PlaneGeometry(a,b),new T.MeshBasicMaterial({map:tex,transparent:true}));
    print.position.z=.071;
    panel.add(frame,card,print);
    // Preserve transparent silhouettes without a rectangular backing.
    const mask=document.createElement('canvas');
    mask.width=mask.height=24;
    const g=mask.getContext('2d');
    g.drawImage(image,0,0,24,24);
    const rgba=g.getImageData(0,0,24,24).data;
    let clear=0;
    for (let i=3;i<rgba.length;i+=4) if (rgba[i]<80) clear++;
    if (clear>10 || portrait) frame.visible=card.visible=false;
    panel.position.set((cx-.5)*w,(.5-cy)*h,0);
    panel.visible=false;
    stage.add(panel);
    return {panel,tex,height:b};
  });
  let current=-1;
  return {
    draw(renderer,shot,frame,showText) {
      const index=shot.index;
      if(current!==index){
        if(current>=0) panels[current].panel.visible=false;
        current=index;
        panels[index].panel.visible=true;
        typeset(canvas,project.brand,items[index].caption||project.brand.tagline,index,items.length,light,portrait);
        ink.needsUpdate=true;
      }
      const p=(frame-shot.startFrame)/Math.max(1,shot.endFrame-shot.startFrame-1);
      const t=p*p*(3-2*p),side=index%2?-1:1;
      const panel=panels[index].panel;
      const horizontal=Math.atan2(panel.position.x,distance);
      panel.rotation.set(.065*(1-t)-.015,-horizontal+side*(.31-.39*t),-.014*side*(1-t));
      panel.position.z=-1.75*(1-t);
      if(portrait){
        panel.rotation.set(-.026*(1.-t),side*(.106-.124*t),0.);
        panel.position.z=-.43*(1.-t);
      }
      bg.children[0].material.uniforms.floorY.value=cy+panels[index].height/h*.5+.036;
      renderer.setRenderTarget(null);
      renderer.clear();
      renderer.render(bg,camera);
      renderer.render(stage,camera);
      if(showText) renderer.render(text,camera);
    },
    dispose() {
      ink.dispose();
      panels.forEach(({tex})=>tex.dispose());
      disposeTree(bg);disposeTree(stage);disposeTree(text);
    },
  };
}
