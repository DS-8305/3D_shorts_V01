import * as T from 'three';
import {U,finishMap} from './surface.js';
import {machine} from './machine.js';
import {endcard} from './drawing.js';
import {shot,shutter} from './timeline.js';
import {optics} from './optics.js';
import {radianceMaterial} from './screen.js';

const vertexShader=`
varying vec2 uv0;
void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}
`;
const floorShader=`
varying vec2 uv0;
uniform float fH,desk,angle,section,light;
uniform sampler2D reflection;
float bulb(vec2 d){return exp(-dot(d,d));}
void main(){
 vec2 uv=uv0;
 vec2 a=(uv-.5)*vec2(1.777778,1.);
 vec3 ray=vec3(2.*a*fH,-1.)*mat3(viewMatrix);
 float closed=step(section,2.01)+step(8.9,section);
 float lineY=.283+.401*closed;
 float off=section==9.?1.-smoothstep(.0,.57,light):1.;
 if(section==9.)lineY=.293+.391*off;
 // Seamless sweep, twin coloured bounce cards and a moving overhead strip.
 vec3 c=vec3(.009,.012,.018);
 vec2 b=vec2(a.x,(uv.y-lineY)*3.81);
 float band=bulb(b*vec2(1.01,1.));
 c+=vec3(.046,.053,.067)*bulb(vec2(a.x*.83,(uv.y-.38)*1.92));
 c+=band*vec3(.099,.12,.153);
 c+=vec3(.047,.085,.131)*bulb(vec2((a.x+.51-.34*light)*2.08,b.y*1.32));
 c+=vec3(.097,.073,.05)*bulb(vec2((a.x-.58+.24*light)*2.62,(b.y-.07)*1.63));
 c+=desk*(vec3(.005,.061,.145)*bulb(vec2((a.x+.394)*2.86,(uv.y-.28)*6.1))+
     vec3(.145,.054,.012)*bulb(vec2((a.x-.47)*3.31,(uv.y-.272)*6.88)));
 c+=vec3(.027,.035,.047)*bulb(vec2(a.x*1.73,(uv.y-.168)*6.93));
 if(ray.y<0.){
   vec2 at=cameraPosition.xz-cameraPosition.y*ray.xz/ray.y;
   vec2 d=abs(at)-vec2(14.92,10.05);
   float edge=length(max(d,vec2(0.)))+min(max(d.x,d.y),0.)-1.;
   float contact=(.13+.87*smoothstep(-1.,5.88,edge))*(.21+.79*smoothstep(-.16,1.56,edge));
   // Two penumbrae displaced by the panel and a tight contact shadow.
   vec2 p=abs(at+vec2(1.6-3.2*light,-1.33))-vec2(15.02,10.47);
   float penumbra=length(max(p,vec2(0.)));
   contact*=.58+.42*smoothstep(.27,7.84,penumbra);
   c*=contact;
   float fade=smoothstep(-.05,.65,edge)*exp(-max(0.,edge)*.071);
   float mip=clamp(.91+max(0.,edge)*.235,.91,5.5);
   vec3 ref=textureLod(reflection,vec2(1.-uv.x,uv.y),mip).rgb;
   c+=ref*fade*(.288+.153*exp(-abs(edge)*.37));
 }
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
 c*=1.-.32*smoothstep(.61,1.08,length(a));
 c+=grain*.008;
 gl_FragColor=vec4(c,1.);
}`;
const card=`
varying vec2 uv0;uniform sampler2D letters;uniform float reveal;
void main(){
 vec2 at=(uv0-vec2(.5,.88-.016*(1.-reveal)))/vec2(.369,.197)+.5;
 vec4 ink=texture2D(letters,at);
 gl_FragColor=vec4(ink.rgb,ink.a*reveal*smoothstep(.0,.2,reveal*1.55-at.x*.59));
}`;
function pass(fragmentShader,uniforms,transparent=false){
 const mat=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,depthTest:false,depthWrite:false,transparent});
 const plane=new T.Mesh(new T.PlaneGeometry(2,2),mat);plane.frustumCulled=false;
 const scene=new T.Scene();scene.add(plane);return scene;
}
const rad=Math.PI/180;
function position(cam,s){
 const [x,y,z]=s.focus,a=rad*s.yaw,b=rad*s.el,h=s.dist*Math.cos(b);
 cam.position.set(x+h*Math.sin(a),y+s.dist*Math.sin(b),z+h*Math.cos(a));
 cam.fov=s.fov;cam.updateProjectionMatrix();
 cam.lookAt(x,y,z);cam.rotateZ(s.roll);cam.updateMatrixWorld();
}
// Reflection about an arbitrary plane. Mirror images are flipped horizontally
// by the material consuming the projection.
function reflectCamera(src,dst,point,n){
 const forward=src.getWorldDirection(new T.Vector3()).reflect(n);
 dst.up.set(0,1,0).applyQuaternion(src.quaternion).reflect(n);
 dst.position.copy(src.position).sub(point).reflect(n).add(point);
 dst.fov=src.fov;dst.updateProjectionMatrix();dst.lookAt(forward.add(dst.position));
}
export function studio(canvas,live=false){
 const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'});
 renderer.autoClear=false;renderer.setClearColor(0x000000);
 const set=new T.Scene(),cam=new T.PerspectiveCamera(27,16/9,3.6,320);
 const reflected=cam.clone(),lens=cam.clone(),other=cam.clone();
 const model=machine(set);
 U.grainMap.value=finishMap();
 const mip={minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true};
 const mirror=new T.WebGLRenderTarget(16,9,mip);
 const glass=new T.WebGLRenderTarget(16,9,mip);
 const glow=new T.WebGLRenderTarget(192,128,{...mip,depthBuffer:false});
 const target=new T.WebGLRenderTarget(16,9,{...mip,samples:live?0:4,depthTexture:new T.DepthTexture(16,9)});
 U.emission.value=glow.texture;U.keyMirror.value=glass.texture;
 const floorVars={reflection:{value:mirror.texture},fH:{value:0},desk:U.desk,angle:{value:0},section:U.section,light:U.light};
 const dofVars={source:{value:target.texture},depthMap:{value:target.depthTexture},pixel:{value:new T.Vector2()},
   focus:{value:0},amount:{value:0},invVP:{value:new T.Matrix4()},exposureVP:{value:new T.Matrix4()},
   shutterSign:{value:0},hingeDelta:{value:0},shutterWidth:{value:1}};
 const titleVars={letters:{value:endcard()},reveal:{value:0}};
 const floor=pass(floorShader,floorVars),dof=pass(live?'#define LIVE\n'+optics:optics,dofVars),type=pass(card,titleVars,true);
 const emission=new T.Scene();
 const emitter=new T.Mesh(new T.PlaneGeometry(2,2),radianceMaterial(model.panel.uniforms));
 emitter.frustumCulled=false;emission.add(emitter);
 const zero=new T.Vector3(),up=new T.Vector3(0,1,0);
 function resize(width,height){
   renderer.setSize(width,height,false);
   const reflectionScale=live?.34:.5;
   mirror.setSize(Math.ceil(width*reflectionScale),Math.ceil(height*reflectionScale));
   glass.setSize(Math.ceil(width*.42),Math.ceil(height*.42));
   target.setSize(width,height);
   U.viewport.value.set(width,height);dofVars.pixel.value.set(1/width,1/height);
 }
 function draw(seconds,shutterWidth=1){
   const s=shot(seconds);
   U.t.value=s.t;U.light.value=s.light;U.open.value=rad*s.lid;U.desk.value=s.desktop*s.power;U.section.value=s.part;
   model.hinge.rotation.x=-U.open.value;
   for(const k of ['boot','power','desktop','app','expand'])model.panel.uniforms[k].value=s[k];
   position(cam,s);
   floorVars.fH.value=Math.tan(s.fov*rad*.5);floorVars.angle.value=s.yaw*rad;
   if(U.desk.value>0.){
     renderer.setRenderTarget(glow);renderer.clear();renderer.render(emission,cam);
   }
   // Only the deck can reflect in the panel, never the panel itself.
   if(s.part===3||s.part===4||s.part===5&&s.desktop<1){
     const normal=new T.Vector3(0,-Math.cos(U.open.value),Math.sin(U.open.value));
     const pivot=model.hinge.position.clone().addScaledVector(normal,.0645);
     reflectCamera(cam,lens,pivot,normal);
     model.hinge.visible=false;
     renderer.setRenderTarget(glass);renderer.clear();renderer.render(set,lens);
     model.hinge.visible=true;
   }
   renderer.setRenderTarget(mirror);renderer.clear();
   if(s.part!==1&&s.part!==4&&s.part!==6&&(!live||s.part!==5)){
     reflectCamera(cam,reflected,zero,up);
     U.mirror.value=1;renderer.render(set,reflected);U.mirror.value=0;
   }
   renderer.setRenderTarget(target);renderer.clear();
   renderer.render(floor,cam);renderer.render(set,cam);
   const shutterPose=shutter(s);
   position(other,shutterPose.other);
   dofVars.invVP.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse);
   dofVars.exposureVP.value.multiplyMatrices(other.projectionMatrix,other.matrixWorldInverse);
   dofVars.shutterSign.value=shutterPose.sign;
   dofVars.hingeDelta.value=(shutterPose.other.lid-s.lid)*rad;
   dofVars.shutterWidth.value=shutterWidth;
   dofVars.focus.value=s.dist+s.focusOffset;
   dofVars.amount.value=s.aperture*canvas.height/960;
   renderer.setRenderTarget(null);renderer.clear();renderer.render(dof,cam);
   if(s.title>0){titleVars.reveal.value=s.title;renderer.render(type,cam)}
 }
 return {draw,resize};
}
