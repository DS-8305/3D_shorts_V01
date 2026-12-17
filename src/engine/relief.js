import { solidGeometry } from './solid-mesh.js';
import * as T from 'three';
import { photoImage } from '../brand/photo-image.js';
import { zones } from '../direction/titles.js';
import { reliefGeometry } from './relief-mesh.js';
import { pass } from './pass.js';
import { disposeTree } from './context.js';

// RGB is display-referred. Preserve the photographed illumination at the
// reference angle. Only add differential lighting for other directions.
const vertexShader=`
attribute float rim;
attribute vec4 edgeColor;
varying vec2 st;
varying vec2 radial;
varying vec3 N;
varying float wall;
varying vec4 sideColor;
varying float worldY;
void main(){
  st=uv;
  radial=position.xz;
  wall=rim;
  sideColor=edgeColor;
  N=normalMatrix*normal;
  worldY=(modelMatrix*vec4(position,1.)).y;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;

const fragmentShader=`
uniform sampler2D photo;
uniform bool solid;
uniform vec2 texel;
uniform vec3 finish;
uniform vec3 tone;
uniform float movement, lamp, mirror, floorY, focus;
varying vec2 st;
varying vec2 radial;
varying vec3 N;
varying float wall;
varying vec4 sideColor;
varying float worldY;
vec3 rgb(vec4 p){return p.rgb/max(.005,p.a);}
float luma(vec3 c){return dot(c,vec3(.22,.68,.10));}
void main(){
  vec4 src=texture2D(photo,st);
  if(solid){
    vec3 n=normalize(N);
    float front=sideColor.a*smoothstep(.1,.91,src.a);
    vec3 base=mix(sideColor.rgb,rgb(src),front);
    if(abs(focus)>.001 && front>.0){
      vec2 blur=texel*abs(focus)*2.;
      vec3 b=rgb(texture2D(photo,st+blur)+texture2D(photo,st-blur)+
        texture2D(photo,st+vec2(-blur.x,blur.y))+texture2D(photo,st+vec2(blur.x,-blur.y)));
      base=mix(base,b,front*clamp(abs(focus)*.21,0.,.64));
    }
    float gloss=finish.x<0.?.39:finish.x;
    vec3 key=normalize(vec3(lamp,.57,.85));
    float diffuse=clamp(dot(n,key),-.4,1.);
    float rimLight=pow(1.-clamp(n.z,0.,1.),3.);
    vec3 ref=reflect(vec3(0.,0.,-1.),n);
    float strip=exp(-pow(abs(ref.x-lamp*.80)*mix(3.,8.,gloss),2.))*smoothstep(-.2,.85,ref.z);
    float shine=pow(max(0.,dot(n,normalize(key+vec3(0.,0.,1.)))),mix(8.,64.,gloss));
    if(wall>1. && length(radial)>.001){
      float angle=atan(radial.x,radial.y)*wall;
      float fade=1.-smoothstep(1.6,3.4,fwidth(angle));
      float flute=.72*cos(angle)+.28*sin(2.*angle);
      base*=1.+(1.-front)*fade*flute*.29;
    }
    float relight=1.-front*(1.-movement*.48);
    vec3 lit=base*(1.+relight*(diffuse-.55)*.28);
    lit+=relight*mix(tone,base,finish.y)*gloss*(.15*strip+.095*shine+.19*rimLight);
    float fade=mirror>.5?.16*exp(-max(0.,floorY-worldY)*20.):1.;
    gl_FragColor=vec4(lit,fade);
    return;
  }
  if(wall>.00001){
    float shading=.98-.24*wall+.055*lamp;
    float fade=mirror>.5?.16*exp(-max(0.,floorY-worldY)*20.):1.;
    gl_FragColor=vec4(sideColor.rgb*shading,fade);
    return;
  }
  // Close the sub-pixel seam between an alpha-filtered front face and
  // a visible wall. At the reference angle retain the original coverage.
  if(sideColor.a>.02 && src.a<1. && movement>.01){
    float add=(1.-src.a)*smoothstep(.01,.42,movement);
    src+=vec4(sideColor.rgb/sideColor.a,1.)*add;
  }
  if(src.a<.055) discard;
  vec3 base=rgb(src);
  vec2 dx=vec2(texel.x,0.),dy=vec2(0.,texel.y);
  float x=luma(rgb(texture2D(photo,st+dx))-rgb(texture2D(photo,st-dx)));
  float y=luma(rgb(texture2D(photo,st+dy))-rgb(texture2D(photo,st-dy)));
  float grain=clamp(length(vec2(x,y))*2.,0.,1.);
  float value=luma(base);
  float gloss=finish.x<0. ? clamp(.30+smoothstep(.56,1.,value)*.45-grain*.29,.08,.78) : finish.x;
  vec3 n=normalize(N+clamp(vec3(-x,-y,0.),-.12,.12)*finish.z);
  vec3 key=normalize(vec3(lamp,.42,.92));
  float diffuse=dot(n,key)-key.z;
  float edge=pow(1.-max(0.,n.z),3.);
  vec3 refl=reflect(vec3(0.,0.,-1.),n);
  float strip=exp(-pow(abs(refl.x-lamp*.62)*mix(3.,11.,gloss),2.))*smoothstep(-.5,.9,refl.z);
  float softbox=pow(max(0.,dot(n,normalize(key+vec3(0.,0.,1.)))),mix(6.,54.,gloss));
  vec3 glint=mix(tone,base,finish.y);
  float ink=1.-.57*grain;
  vec3 lit=base*(1.+movement*(diffuse*.25-wall*.16));
  lit+=movement*ink*glint*((.16*strip+.055*softbox)*gloss+.11*edge*gloss);
  if(abs(focus)>.001){
    vec2 blur=texel*abs(focus)*2.;
    vec3 b=rgb(texture2D(photo,st+blur)+texture2D(photo,st-blur)+
      texture2D(photo,st+vec2(-blur.x,blur.y))+texture2D(photo,st+vec2(blur.x,-blur.y)));
    lit=mix(lit,b,clamp(abs(focus)*.21,0.,.64));
  }
  float alpha=smoothstep(.04,.92,src.a);
  if(mirror>.5) alpha*=.16*exp(-max(0.,floorY-worldY)*20.);
  gl_FragColor=vec4(lit,alpha);
}`;

const background=`
varying vec2 uv0;
uniform vec3 accent;
uniform float light,aspect,phase,floorY,radius,cx,shadow;
void main(){
  vec2 p=vec2((uv0.x-.5)*aspect,uv0.y-.5);
  vec2 q=p-vec2(cx+phase*.09,.045);
  float glow=exp(-dot(q,q)*3.65);
  float horizon=1.-smoothstep(floorY-.05,floorY+.22,p.y);
  vec3 dark=vec3(.042,.050,.077)+accent*(.08+.29*glow)+glow*.155;
  vec3 pale=mix(vec3(.93,.936,.945),accent,.115)+.09*glow;
  vec3 c=light>.5?pale:dark*mix(.54,1.,light+1.);
  c+=.032*horizon;
  vec2 s=vec2((p.x-cx)/max(.015,radius), (p.y-floorY)*40.);
  c*=1.-shadow*(.34*exp(-dot(s,s)*1.8)+.12*exp(-dot(s,s)*.34));
  gl_FragColor=vec4(c,1.);
}`;

// Specular strength, tint from the base colour, micro-normal response.
const finishes={
  auto:[-1,.12,.49],matte:[.12,0,.34],fabric:[.06,.12,1.25],
  gloss:[.78,.06,.25],metal:[.98,.65,.48],glass:[1,0,.12],
};

function introCaption(value,aspect,light) {
  if(!value) return;
  const c=document.createElement('canvas');
  c.width=Math.ceil(1440*aspect); c.height=1440;
  const ctx=c.getContext('2d');
  ctx.font='600 '+Math.round(52*Math.min(1,aspect))+'px "Malgun Gothic", sans-serif';
  ctx.textAlign='center';
  ctx.fillStyle=light?'#171921':'#ffffff';
  ctx.fillText(value,c.width/2,c.height*.092,c.width*.87);
  const texture=new T.CanvasTexture(c),fade={value:0};
  const scene=pass('varying vec2 uv0;uniform sampler2D words;uniform float fade;void main(){vec4 c=texture2D(words,uv0);gl_FragColor=vec4(c.rgb,c.a*fade);}',{words:{value:texture},fade},true);
  return {
    draw(renderer,camera,t) {fade.value=Math.min(1,10*t,10*(1-t));renderer.render(scene,camera);},
    dispose() {texture.dispose();disposeTree(scene);},
  };
}

export function createRelief({project,film,context}) {
  const {renderer}=context;
  const {width,height}=film.profile,aspect=width/height;
  const {relief,items:[item]}=project.story;
  const image=photoImage(item);
  const sample=document.createElement('canvas');
  const k=Math.min(1,(relief.solid?448:288)/Math.max(image.width,image.height));
  sample.width=Math.max(2,Math.round(image.width*k));
  sample.height=Math.max(2,Math.round(image.height*k));
  const g=sample.getContext('2d');
  g.imageSmoothingQuality='high';
  g.drawImage(image,0,0,sample.width,sample.height);
  const build=relief.solid?solidGeometry:reliefGeometry;
  const geo=build(g.getImageData(0,0,sample.width,sample.height),relief);
  const {full,anchors}=geo.userData;
  const extent=geo.boundingBox.getSize(new T.Vector3());
  const scene=new T.Scene();
  const camera=new T.OrthographicCamera(-aspect/2,aspect/2,.5,-.5,.01,12);
  camera.position.z=10;
  const photo=new T.Texture(image);
  photo.premultiplyAlpha=true;
  photo.anisotropy=4;
  photo.needsUpdate=true;
  const floorY={value:0};
  const uniforms={solid:{value:!!relief.solid},photo:{value:photo},texel:{value:new T.Vector2(1/image.width,1/image.height)},
    tone:{value:new T.Vector3(...film.look.tint)},finish:{value:new T.Vector3(...finishes[relief.finish])},
    mirror:{value:0},floorY,movement:{value:0},lamp:{value:0},focus:{value:0}};
  function mesh(reflection){
    const material=new T.ShaderMaterial({vertexShader,fragmentShader,transparent:true,
      uniforms:reflection?{...uniforms,mirror:{value:1}}:uniforms});
    const part=new T.Mesh(geo,material);
    part.renderOrder=reflection?0:1;
    scene.add(part);
    return part;
  }
  const body=mesh(false),mirror=mesh(true);
  const stage={
    aspect:{value:aspect},accent:{value:new T.Color(project.product.options.color).convertLinearToSRGB()},
    light:{value:({black:-1,gradient:0,white:1})[film.look.background]},
    phase:{value:0},floorY,radius:{value:0},cx:{value:0},shadow:{value:1},
  };
  const bg=pass(background,stage);
  const caption=introCaption(item.caption,aspect,stage.light.value===1);
  const {reserved}=zones(film.profile);
  const mirrorY=new T.Matrix4().makeScale(1,-1,1);
  mirror.matrixAutoUpdate=false;
  const offset=new T.Vector3();
  const rad=Math.PI/180;
  return {
    camera,root:body,
    draw(pose,showText) {
      const {phase,name}=pose;
      const end=name==='hero',detail=['detail','feature','brand'].includes(name);
      const x=end?(reserved.x+reserved.width/2-width/2)/height:0;
      const y=end?.5-(reserved.y+reserved.height/2)/height:0;
      const w=end?reserved.width/height:aspect*.855;
      const h=end?reserved.height/height:.765;
      const turn=relief.solid && name==='action';
      const span=turn?2*geo.userData.radius:extent.x;
      const rise=turn?2*geo.userData.halfHeight:extent.y;
      const scale=Math.min(w/span,h/rise)*pose.zoom*Math.tan(15*rad)/Math.tan(pose.fov*.5*rad);
      const yaw=(relief.solid?pose.yaw%360:T.MathUtils.clamp(pose.yaw,-24,24))*rad*(full?.23:1);
      const pitch=Math.min(18,pose.el)*rad*(full?.24:1);
      if(geo.userData.axis){
        body.quaternion.setFromAxisAngle(geo.userData.axis,-yaw);
        body.rotateX(pitch);
      } else body.rotation.set(pitch,-yaw,0,'YXZ');
      body.scale.setScalar(scale);
      if(detail) {
        const i=name==='detail'?0:name==='feature'?1:2;
        offset.copy(anchors[i]).applyEuler(body.rotation).multiplyScalar(scale*.9);
      } else offset.set(0,0,0);
      body.position.set(x-offset.x+pose.panX*aspect,y-offset.y+pose.panY,0);
      body.updateMatrix();
      floorY.value=body.position.y-rise*scale*.5-.027;
      mirror.visible=!full&&!detail;
      mirror.matrix.multiplyMatrices(mirrorY,body.matrix);
      mirror.matrix.elements[13]+=2*floorY.value;
      mirror.matrixWorldNeedsUpdate=true;
      stage.cx.value=body.position.x;
      stage.radius.value=span*scale*.57;
      stage.phase.value=turn?0:Math.sin(pose.t*.85);
      stage.shadow.value=detail||full?0:1;
      uniforms.movement.value=Math.min(1,Math.hypot(relief.solid?2*Math.sin(yaw/2):yaw,pitch)*4.8);
      uniforms.lamp.value=turn?-.54:Math.sin((phase-.45)*3+pose.part*2.15)*.86;
      uniforms.focus.value=pose.focusOffset;
      renderer.setRenderTarget(null);
      renderer.clear();
      renderer.render(bg,camera);
      renderer.render(scene,camera);
      if(showText && name==='intro') caption?.draw(renderer,camera,phase);
    },
    dispose() {caption?.dispose();photo.dispose();disposeTree(scene);disposeTree(bg);},
  };
}
