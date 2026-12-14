import * as T from 'three';
import {U,common,vert} from './surface.js';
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
 float phase=time*.82+.26*sin(time*1.02);
 float entry=1.-smoothstep(.51,2.97,time);
 vec2 p=(uv-.5)*vec2(1.52,-1.);
 p+=vec2(-.145+.042*sin(.85*time)+entry*.28,.087+.023*cos(.83*time)-.058*entry);
 p.x-=.214*p.y+.048*sin(time*.72+3.*p.y)-.044*entry;
 float r=length(p);
 float a=atan(p.y,p.x);
 float sn=sin(a),cs=cos(a);
 float hole=.154+.033*sin(2.*a-.61+.53*sin(phase))+.018*cos(phase)-.084*entry;
 float outer=.713-.159*cs+.053*sn+.049*cos(2.*a+.48*sin(.7*phase))+.019*sin(3.*a+phase*.43)+entry*(.18*cs-.11*sn);
 float l=(r-hole)/(outer-hole);
 float b=a-.49*l+.29*sin(2.5*l+phase*.4);
 float m=sin(b*2.+phase-.67*l);
 float f=6.35*l+.94*sin(2.5*l+.36*phase+.68*sin(a+.58*phase))
       +1.41*sin(a-3.12*l+phase*.38)+.26*sin(2.*a-2.9*l+phase*.24)+.47*phase+entry*(1.19*sn-.2);
 f+=.23*sin(3.*a+phase*.7-2.6*l)*sin(l*3.14);
 float tooth=fract(f);
 float w=max(.009,fwidth(f)*.33);
 float edge=min(tooth,1.-tooth);
 float hor=cos(b-.31)+.14*sin(2.*a-1.8*l+.4*phase);
 float hot=smoothstep(.044,.5,hor+.16*sin(3.*l+.5*phase));
 float mid=smoothstep(-.61,.18,hor);
 vec3 base=mix(vec3(.039,.167,.514),vec3(.262,.125,.372),mid);
 vec3 neon=mix(mix(vec3(.065,.793,1.),vec3(.251,.4,1.),smoothstep(-.28,.7,sn)),vec3(.868,.410,.866),mid);
 vec3 ice=mix(vec3(.64,.93,1.),vec3(1.,.732,.87),mid);
 base=mix(base,vec3(.55,.222,.124),hot);
 neon=mix(neon,vec3(1.,.602,.381),hot);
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
 float glint=.37*gauss(edge,.019+w)+.72*gauss(edge,.008+w)+.37*gauss(tooth-.938,.006+w);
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
 vec3 dark=vec3(.012,.017,.03)+.019*gauss(r,.67);
 float mask=smoothstep(-.002,.009,l)*(1.-smoothstep(.99,1.006,l));
 c+=ice*(gauss(l-.006,.006)*.45+gauss(l-.99,.01)*.57);
 return mix(dark,c,mask);
}`;

const content=`
uniform sampler2D ui,icons;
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
 vec3 glass=vec3(.009,.011,.016);
 glass+=.022*gauss(dir.x+.18*dir.y-.31,.49);
 glass+=.043*gauss(dir.x*.84-dir.y*.69+.16,.133)*gauss(dir.y-.18,.53);
 glass+=vec3(.068,.078,.09)*gauss(dir.x+.57+.13*dir.y,.121)*gauss(dir.y-.07,.5);
 if(dir.y<-.00001){
   vec3 hit=P+dir*((1.25-P.y)/dir.y);
   float refl=1.-smoothstep(-.16,.07,box(hit.xz,vec2(16.,11.),1.1));
   float kb=1.-smoothstep(-.04,.09,box(hit.xz+vec2(0.,3.9),vec2(13.7,5.7),.5));
   vec2 grid=fract((hit.xz+vec2(.0,9.55))/vec2(1.8,1.884))-.5;
   float keys=smoothstep(.36,.49,max(abs(grid.x),abs(grid.y)));
   glass+=vec3(.083,.084,.09)*refl*(1.-kb*(.68+.19*keys));
 }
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
 c+=vec3(.02,.036,.067)*(1.-smoothstep(.006,.008,lens))+.05*gauss(lens-.008,.001);
 c+=.018*(noise(gl_FragCoord.xy)-.5);
 gl_FragColor=vec4(c,1.);
}`;
export function display(){
 const uniforms={...U,ui:{value:chromeUI()},icons:{value:dock()}};
 for(const k of ['boot','power','desktop','app','expand'])uniforms[k]={value:0};
 return new T.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader:common+wallpaper+glass+content});
}
