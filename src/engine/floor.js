// A translucent base needs a wider, softer contact patch than an opaque box.
// The mirror contains the actual scene, including the open applicator.
export const crystalFloor=`
varying vec2 uv0;
uniform float fH,light,aspect,baseAngle,mode;
uniform vec3 origin,backdrop;
uniform vec2 scale;
uniform sampler2D reflection;
float soft(vec2 p){return exp(-dot(p,p));}
void main(){
  vec2 a=(uv0-.5)*vec2(aspect,1.);
  vec3 ray=vec3(2.*a*fH,-1.)*mat3(viewMatrix);
  float key=soft((a-vec2(.16-.18*light,-.12))*vec2(2.65,2.1));
  float strip=soft(vec2((a.x-.5+.29*a.y)*5.,(a.y+.19)*2.7));
  float top=smoothstep(.025,.52,a.y);
  vec3 c=mix(vec3(.51,.386,.465),vec3(.84,.706,.76),key)+.18*strip;
  c=mix(c,vec3(.298,.176,.273),top);
  if(mode>1.5) c=vec3(.043,.038,.056)+vec3(.18,.119,.166)*key+.067*strip;
  if(mode>2.5) c=vec3(.811,.79,.818)+.092*key+.055*strip+.035*top;
  if(ray.y<0.){
    vec2 at=(cameraPosition.xz-origin.xz-(cameraPosition.y-origin.y)*ray.xz/ray.y)/scale;
    float ca=cos(baseAngle),sa=sin(baseAngle);
    vec2 unit=mat2(ca,sa,-sa,ca)*at/vec2(16.,11.);
    float edge=max(abs(unit.x),abs(unit.y))-1.;
    float reach=length(at/vec2(16.,11.));
    float glass=1.-smoothstep(0.,2.8,reach);
    c+=.037*glass;
    float shadow=soft((unit+vec2(.11,-.12))*vec2(.71,.62));
    c*=1.-.19*shadow-.175*(1.-smoothstep(-.13,.18,edge));
    float fade=exp(-max(0.,edge)*.56)*smoothstep(.01,.135,edge);
    vec3 ref=textureLod(reflection,vec2(1.-uv0.x,uv0.y),min(5.,.78+reach*.23)).rgb;
    float intensity=max(max(ref.r,ref.g),ref.b);
    c=mix(c,ref,.37*fade*smoothstep(.005,.27,intensity));
  }
  gl_FragColor=vec4(c,1.);
}`;

import { backdropShader } from './backdrop.js';
export const floorShader=`
varying vec2 uv0;
uniform float fH,desk,section,light,aspect,roundBase,mode,keyLight;
uniform vec3 lightTint;
uniform vec3 origin,backdrop;
uniform vec2 scale;
uniform float baseAngle;
uniform sampler2D reflection;
float bulb(vec2 d){return exp(-dot(d,d));}
void main(){
 vec2 uv=uv0;
 vec2 a=(uv-.5)*vec2(aspect,1.);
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
 ${backdropShader}
 if(ray.y<0.){
   vec2 at=(cameraPosition.xz-origin.xz-(cameraPosition.y-origin.y)*ray.xz/ray.y)/scale;
   if(baseAngle!=0.){
     float ca=cos(baseAngle),sa=sin(baseAngle);
     at=mat2(ca,sa,-sa,ca)*(at*scale)/scale;
   }
   vec2 d=abs(at)-vec2(14.92,10.05);
   float edge=length(max(d,vec2(0.)))+min(max(d.x,d.y),0.)-1.;
   if(roundBase>.5)edge=(length(at/vec2(16.,11.1))-1.)*12.;
   float contact=(.13+.87*smoothstep(-1.,5.88,edge))*(.21+.79*smoothstep(-.16,1.56,edge));
   // Two penumbrae displaced by the panel and a tight contact shadow.
   vec2 p=abs(at+vec2(1.6-3.2*light,-1.33))-vec2(15.02,10.47);
   float penumbra=length(max(p,vec2(0.)));
   contact*=.58+.42*smoothstep(.27,7.84,penumbra);
   if(roundBase>.5)contact=mix(.22,1.,smoothstep(-1.7,4.4,edge));
   c*=contact;
   float fade=smoothstep(-.05,.65,edge)*exp(-max(0.,edge)*.071);
   float mip=clamp(.91+max(0.,edge)*.235,.91,5.5);
   vec3 ref=textureLod(reflection,vec2(1.-uv.x,uv.y),mip).rgb;
   if(mode>2.5)c-=vec3(.088)*fade*max(max(ref.r,ref.g),ref.b);
   else c+=ref*fade*(.288+.153*exp(-abs(edge)*.37));
 }
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
 c*=1.-(mode>2.5?.031:.32)*smoothstep(.61,1.08,length(a));
 c+=grain*.008;
 gl_FragColor=vec4(c,1.);
}`;

// Several moving contact patches use local ellipse axes on the floor plane.
// Keep the original V2 shader byte-for-byte for models with one footprint.
export const contactFloor=`
uniform vec4 patches[5];
uniform vec2 axes[5];
uniform int patchCount;
`+floorShader.replace('   c*=contact;',`
   vec2 ground=cameraPosition.xz-cameraPosition.y*ray.xz/ray.y;
   float nearest=20.;
   for(int i=0;i<5;i++){
     if(i>=patchCount)break;
     vec2 a=axes[i],delta=ground-patches[i].xy;
     vec2 local=mat2(a.x,a.y,-a.y,a.x)*delta;
     nearest=min(nearest,length(local/patches[i].zw));
   }
   contact=mix(.93,1.,smoothstep(-1.,5.,edge))*mix(.165,1.,smoothstep(.61,1.43,nearest));
   edge=(nearest-1.)*11.;
   c*=contact;`);
