import * as T from 'three';
import {U} from './surface.js';
import {machine} from './machine.js';
import {endcard} from './drawing.js';
import {shot} from './timeline.js';

const vertexShader=`
varying vec2 uv0;
void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}
`;
const floorShader=`
varying vec2 uv0;
uniform float fH,desk,angle;
uniform sampler2D reflection;
float bulb(vec2 d){return exp(-dot(d,d));}
void main(){
 vec2 uv=uv0;
 vec2 a=(uv-.5)*vec2(1.777778,1.);
 vec3 ray=vec3(2.*a*fH,-1.)*mat3(viewMatrix);
 float gradient=.322+.356*smoothstep(1.70,2.52,angle)*(.36+.64*(1.-smoothstep(2.75,3.38,angle)));
 vec3 c=vec3(.012,.015,.020);
 c+=vec3(.043,.052,.062)*bulb(vec2(a.x*.76,(uv.y-.29)*2.1));
 float broad=bulb(vec2(a.x*1.1,(uv.y-gradient)*4.0));
 c+=vec3(.114,.131,.178)*broad;
 c+=desk*(vec3(.015,.038,.087)*bulb(vec2((a.x+.48)*3.,(uv.y-.275)*6.))+
   vec3(.074,.031,.022)*bulb(vec2((a.x-.54)*3.8,(uv.y-.288)*6.)));
 if(ray.y<0.){
   vec2 at=cameraPosition.xz-cameraPosition.y*ray.xz/ray.y;
   vec2 d=abs(at)-vec2(14.92,10.05);
   float edge=length(max(d,vec2(0.)))+min(max(d.x,d.y),0.)-1.;
   float contact=(.22+.78*smoothstep(-1.,6.,edge))*(.42+.58*smoothstep(-.24,1.3,edge));
   c*=contact;
   float fade=smoothstep(-.05,.65,edge)*exp(-max(0.,edge)*.071);
   float mip=clamp(1.+max(0.,edge)*.19,1.,4.);
   vec3 ref=textureLod(reflection,vec2(1.-uv.x,uv.y),mip).rgb;
   c+=ref*fade*(.25+.14*exp(-abs(edge)*.37));
 }
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
 c*=1.-.39*smoothstep(.61,1.08,length(a));
 c+=grain*.008;
 gl_FragColor=vec4(c,1.);
}`;
const bokeh=`
varying vec2 uv0;uniform sampler2D source,depthMap;
uniform vec2 pixel;uniform float focus,amount;
float coc(vec2 p){
 float z=texture2D(depthMap,p).r;
 float d=1152./(320.-z*316.4);
 return clamp(abs(d-focus)*amount-.42,.0,14.);
}
void main(){
 float rad=coc(uv0);
 vec3 color=texture2D(source,uv0).rgb;
 if(rad>.13){
   vec3 sum=color*2.;float weight=2.;
   vec2 dir=vec2(1.,0.);
   for(int i=0;i<22;i++){
    dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
    vec2 v=uv0+dir*pixel*rad*sqrt((float(i)+.5)/22.);
    float w=.095+.905*smoothstep(0.,rad*.63,coc(v));
    sum+=texture2D(source,v).rgb*w;weight+=w;
   }
   color=sum/weight;
 }
 gl_FragColor=vec4(color,1.);
}`;
const card=`
varying vec2 uv0;uniform sampler2D letters;uniform float reveal;
void main(){
 vec2 at=(uv0-vec2(.5,.88-.016*(1.-reveal)))/vec2(.338,.18)+.5;
 vec4 ink=texture2D(letters,at);
 gl_FragColor=vec4(ink.rgb,ink.a*reveal);
}`;
function pass(fragmentShader,uniforms,transparent=false){
 const mat=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,depthTest:false,depthWrite:false,transparent});
 const plane=new T.Mesh(new T.PlaneGeometry(2,2),mat);plane.frustumCulled=false;
 const scene=new T.Scene();scene.add(plane);return scene;
}
export function studio(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.autoClear=false;
 renderer.setClearColor(0x000000);
 const set=new T.Scene(),cam=new T.PerspectiveCamera(27,16/9,3.6,320);
 const reflected=cam.clone();reflected.up.set(0,-1,0);
 const model=machine(set),rad=Math.PI/180;
 const mirror=new T.WebGLRenderTarget(16,9,{minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true});
 const target=new T.WebGLRenderTarget(16,9,{depthTexture:new T.DepthTexture(16,9)});
 const floorVars={reflection:{value:mirror.texture},fH:{value:0},desk:U.desk,angle:{value:0}};
 const dofVars={source:{value:target.texture},depthMap:{value:target.depthTexture},pixel:{value:new T.Vector2()},focus:{value:0},amount:{value:0}};
 const titleVars={letters:{value:endcard()},reveal:{value:0}};
 const floor=pass(floorShader,floorVars),dof=pass(bokeh,dofVars),type=pass(card,titleVars,true);
 function resize(width,height){
   renderer.setSize(width,height,false);
   mirror.setSize(Math.ceil(width/2),Math.ceil(height/2));
   target.setSize(width,height);
   dofVars.pixel.value.set(1/width,1/height);
 }
 function draw(seconds){
   const s=shot(seconds);
   U.t.value=s.t;U.light.value=s.light;U.open.value=rad*s.lid;U.desk.value=s.desktop*s.power;
   model.hinge.rotation.x=-U.open.value;
   for(const k of ['boot','power','desktop','app','expand'])model.panel.uniforms[k].value=s[k];
   const [x,y,z]=s.focus,a=rad*s.yaw,b=rad*s.el;
   const r=s.dist*Math.cos(b);
   cam.position.set(x+r*Math.sin(a),y+s.dist*Math.sin(b),z+r*Math.cos(a));
   cam.fov=s.fov;cam.updateProjectionMatrix();cam.lookAt(x,y,z);cam.rotateZ(s.roll);
   floorVars.fH.value=Math.tan(s.fov*rad*.5);floorVars.angle.value=a;
   reflected.fov=s.fov;reflected.updateProjectionMatrix();
   reflected.position.copy(cam.position);reflected.position.y*=-1;reflected.lookAt(x,-y,z);reflected.rotateZ(-s.roll);
   renderer.setRenderTarget(mirror);renderer.clear();
   if(s.part!==3){
     U.mirror.value=1;renderer.render(set,reflected);U.mirror.value=0;
   }
   renderer.setRenderTarget(s.aperture?target:null);renderer.clear();
   renderer.render(floor,cam);renderer.render(set,cam);
   if(s.aperture){
     dofVars.focus.value=s.dist+s.focusOffset;
     dofVars.amount.value=s.aperture*canvas.height/960;
     renderer.setRenderTarget(null);
     renderer.render(dof,cam);
   }
   if(s.title>0){titleVars.reveal.value=s.title;renderer.render(type,cam)}
 }
 return {draw,resize};
}
