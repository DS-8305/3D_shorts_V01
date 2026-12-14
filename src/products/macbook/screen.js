import * as T from 'three';
import {common,vert} from '../../engine/surface.js';
import {dock,chromeUI} from './desktop.js';

const wallpaper=`
vec3 dunes(vec2 uv){
 vec2 p=uv-vec2(.012*sin(t*.48),.004*cos(t*.8));
 float h=p.x+.06*p.y;
 vec3 c=mix(vec3(.08,.29,.60),vec3(.42,.51,.97),smoothstep(-.12,.49,h));
 c=mix(c,vec3(.84,.74,1.),smoothstep(.39,.81,h));
 c=mix(c,vec3(.62,.32,.79),smoothstep(.75,1.,h));
 c=mix(c,vec3(.029,.067,.30),smoothstep(.12,.84,p.y));
 for(int k=0;k<5;k++){
   float i=float(k);
   float x=p.x-.786+i*.095;
   float v=.09*i-.015+.015*sin(.86*t+i*.32);
   float ridge=v+(.485+.081*sin(x*5.+.4))*(1.-cos(min(abs(x),.563)*8.0))*.5;
   float left=0.218+.146*i+.26*(1.-cos(p.x*5.25+i*.62))*.5;
   float f=mix(left,ridge,smoothstep(.23,.53,p.x+.058*i));
   if(k==4)f=.404+.504*(1.-cos(x*7.31))*.5+.027*sin(10.*x+.93)+.008;
   float d=p.y-f;
   float blue=smoothstep(.43,.85,p.x-.060*i)*(1.-.83*smoothstep(.34,.91,p.y));
   float glow=.46+.48*gauss(x+.08,.168)+.45*gauss(x-.148,.1)+.55*gauss(p.x,.22);
   vec3 rim=mix(vec3(.24,1.,1.),vec3(1.,.68,.69),blue);
   vec3 crest=mix(vec3(.02,.45,.94),vec3(.62,.216,.86),blue);
   vec3 mid=mix(vec3(.066,.173,.52),vec3(.27,.091,.61),blue);
   vec3 bottom=mix(vec3(.031,.043,.163),vec3(.04,.105,.417),sat(.55+1.7*x));
   vec3 core=mix(mid,bottom,smoothstep(.031,.42,d));
   if(k==4) core=mix(core,vec3(.034,.04,.134),.5*gauss(x+.12,.2));
   core+=.17*gauss(x-.167,.06)*vec3(.17,.57,1.);
   core=mix(core,crest,gauss(d,.084)*(.43+.39*glow));
   core=mix(core,rim,gauss(d,.027)*(.16+.5*glow));
   core+=rim*.42*gauss(d,.004)*glow;
   c+=rim*(.28*gauss(d,.016)+.118*gauss(d,.061))*glow;
   c=mix(c,core,smoothstep(-.0015,.0015,d));
 }
 return c;
}`;
// Iridescent moving glass. A radial parameter follows the bent axis of
// the aperture. Spiral facets carry anisotropic highlights at three scales.
const glass=`
vec3 prism(vec2 uv){
 float time=t-11.;
 float phase=time*.831+.19*sin(time*1.1);
 float entry=1.-smoothstep(.51,2.97,time);
 vec2 p=(uv-.5)*vec2(1.52,-1.);
 p+=vec2(-.106+.075*sin(.83*time)+entry*.16,.053+.031*cos(.81*time)-.043*entry);
 p.x-=.34*p.y+.039*sin(time*.72+4.*p.y)-.052*entry;
 p.y+=.072*sin(p.x*5.7+.81*phase)+.021*sin(p.x*7.3-phase);
 p.y*=1.+.16*cos(4.*p.x+.58*phase);
 float r=length(p);
 float a=atan(p.y,p.x);
 float sn=sin(a),cs=cos(a);
 float hole=.13+.025*sin(2.*a-.61+.53*sin(phase))+.018*cos(phase)-.084*entry;
 float outer=.76-.106*cs+.045*sn+.094*cos(2.*a-.31*sin(.7*phase))+.033*sin(3.*a+phase*.43)+entry*(.18*cs-.11*sn);
 float l=(r-hole)/(outer-hole);
 float b=a-.59*l+.35*sin(2.5*l+phase*.4);
 float m=sin(b*2.+phase-.67*l);
 float f=5.23*l+1.16*sin(2.5*l+.36*phase+.68*sin(a+.58*phase))
       +1.38*sin(a-3.71*l+phase*.37)+.4*sin(2.*a-2.86*l+phase*.36)+.63*phase+entry*(1.19*sn-.2);
 f+=.23*sin(3.*a+phase*.7-2.6*l)*sin(l*3.14);
 float tooth=fract(f);
 float w=min(.23,max(.012,fwidth(f)*.46));
 float edge=min(tooth,1.-tooth);
 float hor=cos(b-.12)+.25*sin(2.*a-2.4*l+.47*phase);
 float hot=smoothstep(.044,.5,hor+.16*sin(3.*l+.5*phase));
 float mid=smoothstep(-.61,.18,hor);
 vec3 base=mix(vec3(.018,.111,.39),vec3(.206,.126,.398),mid);
 vec3 neon=mix(mix(vec3(.071,.818,1.),vec3(.297,.547,1.),smoothstep(-.28,.7,sn)),vec3(.834,.533,.943),mid);
 vec3 ice=mix(vec3(.64,.93,1.),vec3(1.,.732,.87),mid);
 base=mix(base,vec3(.61,.229,.096),hot);
 neon=mix(neon,vec3(1.,.587,.28),hot);
 ice=mix(ice,vec3(1.,.901,.712),hot);
 float lit=gauss(sn-.48,.64)*.45+.51+.18*hot;
 lit+=.58*gauss(1.-cos(b+2.24),.29)+.24*gauss(cos(b-2.09),.34);
 lit*=.62+.42*smoothstep(-.1,.87,l)+.21*sin(l*4.+b+.5*phase);
 float rift=sin(b*3.-.54*phase+2.*l);
 float key=.12+.51*rift+.24*m+.31*sn;
 float glass=.057+.23*pow(1.-tooth,2.)+.48*gauss(tooth-.71,.227);
 glass+=.39*gauss(tooth-.5+.21*m,.251)*(.51+.49*rift);
 vec3 c=base*glass+vec3(.006,.009,.027);
 c+=neon*(.39*gauss(tooth-.87,.105)+.23*gauss(tooth-.12,.109)+.39*gauss(tooth-.8+key,.198));
 c+=ice*(.6*gauss(tooth-.91+key,.069)+.38*gauss(tooth-.11+.13*m,.038))*gauss(key,.47);
 c*=lit;
 c*=.52+.48*smoothstep(.03,.14,tooth);
 c+=neon*.26*gauss(tooth-.947,.054);
 float glint=.34*gauss(edge,.022+w)+.57*gauss(edge,.011+w)+.29*gauss(tooth-.938,.009+w);
 c+=ice*glint*(.39+.56*lit)*(.76+.24*sin(b*7.+l*12.));
 c+=ice*(.42*gauss(key-.07,.048)+.094*gauss(key,.23))*gauss(tooth-.84,.19);
 float band=sin(a*2.+l*3.33+phase*.8)*.28+.19*rift;
 c+=ice*.47*gauss(tooth-.53+band,w*.6+.015)*(.5+.5*m);
 c+=vec3(.62,.42,.87)*.49*gauss(tooth-.18,w*.62+.028)*(.5+.5*rift);
 c*=.45+.55*smoothstep(.0,.46,l+.31*hot);
 c+=neon*.105*gauss(tooth-.47,.34)*gauss(sn+.19,.38);
 c+=ice*.34*gauss(.69*sn-.44*cs-.24*tooth+.32,.065)*gauss(tooth-.68,.28);
 c*=.58+.42*smoothstep(.026,.079,tooth);
 c+=vec3(.15,.187,.213)*gauss(l-.8,.195)*gauss(sn-.7,.14);
 // Two reflected rails and shallow caustics in each twisted facet.
 float cut=.244+.13*rift+.07*sin(4.*a-6.3*l+.45*phase);
 float blade=gauss(tooth-cut,.012+.53*w)+.31*gauss(tooth-cut+.071,.014+.71*w);
 float foil=gauss(tooth-.69-.203*sin(3.*b+phase*.43),.032+w);
 vec3 dispersion=mix(vec3(.03,.53,.921),vec3(1.,.322,.103),hot);
 c+=blade*mix(neon,ice,.61)*(.28+.49*sat(m));
 c+=dispersion*.56*gauss(tooth-cut-.026,.012+.42*w);
 c+=foil*(.19+.48*sat(rift))*ice;
 c+=neon*gauss(abs(rift)-.83,.17)*gauss(tooth-.705,.13)*.23;
 c*=.66+.34*smoothstep(-.07,.25,l);
 c=mix(c,c.bgr*.08+ice*.41,.31*gauss(tooth-.5,.17)*sat(m));
 c+=.135*gauss(l-.92,.23)*ice*gauss(hor+.78,.31);
 vec3 dark=vec3(.006,.011,.024)+.019*gauss(r,.67);
 float mask=smoothstep(-.002,.009,l)*(1.-smoothstep(.99,1.006,l));
 c+=ice*(gauss(l-.006,.006)*.45+gauss(l-.99,.01)*.57);
 // Soft shoulder keeps the fine cyan and champagne speculars coloured.
 float peak=max(c.r,max(c.g,c.b));
 if(peak>.76)c*=(.76+.22*(1.-exp(-4.65*(peak-.76))))/peak;
 return mix(dark,c,mask);
}`;

const content=`
uniform sampler2D ui,icons,keyMirror;
uniform vec2 viewport;
uniform float boot,power,desktop,app,expand;
vec3 layer(vec3 c,sampler2D s,vec2 p,vec4 clip,float alpha){
  vec4 a=texture2D(s,vec2(0.,1.)+(clip.xy+clamp(p,0.,1.)*clip.zw)*vec2(1.,-1.));
  float inside=step(0.,min(min(p.x,p.y),min(1.-p.x,1.-p.y)));
  return mix(c,a.rgb,a.a*alpha*inside);
}
vec3 os(vec2 uv){

 vec3 c=dunes(uv);
 c=layer(c,ui,uv/vec2(1.,.034),vec4(0.,step(.2,app)*56.,2400.,54.)/vec4(2400.,384.,2400.,384.),1.);
 float lift=1.-pow(1.-smoothstep(9.64,10.23,t),3.);
 vec2 dp=(uv-vec2(.180,1.018-.104*lift))/vec2(.64,.075);
 c=layer(c,icons,dp,vec4(0.,0.,1.,1.),1.);
 if(app>0.){
   vec2 wh=mix(vec2(.773,.707),vec2(1.),expand)*(.14+.86*app);
   vec2 center=mix(vec2(.683,.955),vec2(.5,.46+.04*expand),app);
   vec2 u=(uv-center)/wh+.5;
   float dist=box((uv-center)*vec2(1.52,1.),.5*wh*vec2(1.52,1.),.014*(1.-expand));
   float shadow=box((uv-center-vec2(0.,.012))*vec2(1.52,1.),.5*wh*vec2(1.52,1.),.018);
   c*=1.-app*.68*(1.-smoothstep(-.01,.061,shadow));
   float bar=.052*(1.-expand);
   if(dist<.002){
    vec3 video=prism(vec2(u.x,(u.y-bar)/(1.-bar)));
    if(u.y<bar)video=layer(video,ui,u/vec2(1.,bar),vec4(0.,112.,2400.,82.)/vec4(2400.,384.,2400.,384.),1.);
    else video=layer(video,ui,(u-vec2(.309,.782))/vec2(.382,.116),vec4(.0,204.,898.,174.)/vec4(2400.,384.,2400.,384.),
       smoothstep(11.42,11.71,t)*(1.-smoothstep(12.01,12.38,t)));
    video+=vec3(.47)*gauss(dist,.00144)*(1.-expand);
    c=mix(c,video,smoothstep(0.,.38,app)*(1.-smoothstep(-.0007,.0012,dist)));
   }
 }
 vec2 pos=mix(vec2(.52,.52),vec2(.683,.954),smoothstep(9.86,10.76,t));
 pos=mix(pos,vec2(.726,.74),smoothstep(11.11,11.8,t));
 float click=1.-.25*gauss(t-10.97,.042);
 c=layer(c,ui,(uv-pos)/vec2(.0114,.0264)/click,vec4(959.,212.,84.,121.)/vec4(2400.,384.,2400.,384.),
        smoothstep(9.92,10.18,t)*(1.-smoothstep(12.11,12.59,t)));
 return c;
}
void main(){
 vec2 xy=(vec2(st.x,1.-st.y)-.5)*vec2(31.646,21.92);
 if(box(xy,vec2(15.823,10.96),.985)>0.)discard;
 vec2 uv=(xy+vec2(0.,.429))/vec2(31.03,20.5)+.5;
 vec3 dir=reflect(normalize(P-cameraPosition),normalize(N));
 float edgeF=pow(1.-sat(dot(normalize(N),normalize(cameraPosition-P))),3.);
 vec3 glass=vec3(.008,.011,.017);
 float reflectionAngle=dir.x+.33*dir.y+.20*sin(t*.73);
 glass+=vec3(.033,.049,.071)*gauss(reflectionAngle-.48,.244)*gauss(dir.y,.55);
 glass+=vec3(.025,.029,.034)*gauss(dir.x-.42*dir.y+.8,.29);
 glass+=vec3(.04,.046,.06)*gauss(uv.x+.4*uv.y+1.3-1.92*light,.17)*(1.-desktop);
 if(mirror<.5&&desktop<1.){
    vec2 q=gl_FragCoord.xy/viewport;
    vec3 keys=textureLod(keyMirror,vec2(1.-q.x,q.y),.81).rgb;
    glass+=keys*(.256+edgeF*.29)*sat(1.-desktop);
 }
 glass+=vec3(.084,.093,.12)*edgeF;
 vec3 c=glass;
 if(power>0.&&box((uv-.5)*vec2(31.03,20.5),vec2(15.515,10.25),uv.y<.5?.72:.07)<0.){
   if(desktop<1.){
     c=layer(c,ui,(uv-vec2(.454,.412))/vec2(.092,.139),vec4(1211.,202.,178.,178.)/vec4(2400.,384.,2400.,384.),power);
     float d=box(uv-vec2(.5,.604),vec2(.069,.0026),.00245);
     c=mix(c,vec3(mix(.25,1.,1.-smoothstep(-.001,.001,uv.x-.431-boot*.138))),power*(1.-smoothstep(-.00065,.00075,d)));
   }
   if(desktop>0.){vec3 osColor;if(expand>.9999)osColor=prism(uv);else osColor=os(uv);c=mix(c,osColor+glass*.33,desktop*power);}
 }
 float notch=box((uv-vec2(.5,.004))*vec2(1.514,1.),vec2(.086,.027),.0096);
 float lens=length((uv-vec2(.5,.015))*vec2(1.514,1.));
 c=mix(c,glass*.43+vec3(.02,.024,.03),1.-smoothstep(-.001,.001,notch));
 c+=vec3(.019,.034,.071)*(1.-smoothstep(.005,.008,lens))+.05*gauss(lens-.008,.001)+vec3(.06,.09,.19)*gauss(lens-.004,.0011);
 c+=.005*(noise(gl_FragCoord.xy)-.5);
 gl_FragColor=vec4(c,1.);
}`;
export function display(U){
 const uniforms={...U,ui:{value:chromeUI()},icons:{value:dock()}};
 for(const k of ['boot','power','desktop','app','expand'])uniforms[k]={value:0};
 return new T.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader:common+wallpaper+glass+content});
}
export function radianceMaterial(uniforms){
 // Rasterise the same display at low resolution for indirect illumination.
 const fragmentShader=common+wallpaper+glass+content.slice(0,content.indexOf("void main()"))+`
 void main(){
   vec2 uv=vec2(st.x,1.-st.y);
   vec3 color;
   if(expand>.9999)color=prism(uv);else color=os(uv);
   gl_FragColor=vec4(color,1.);
 }`;
 const vertexShader=`varying vec2 st;
 void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`;
 return new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,depthWrite:false,depthTest:false});
}
