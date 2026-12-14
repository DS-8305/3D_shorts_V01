import * as T from 'three';
export const U={t:{value:0},light:{value:0},desk:{value:0},open:{value:0},mirror:{value:0}};
export const vert=`
varying vec3 P,N; varying vec2 st;
void main(){
 st=uv;
 P=(modelMatrix*vec4(position,1.)).xyz;
 N=mat3(modelMatrix)*normal;
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`;
export const common=`
varying vec3 P,N; varying vec2 st;
uniform float t,light,desk,open,mirror;
float sat(float a){return clamp(a,0.,1.);}
float sq(float a){return a*a;}
float gauss(float x,float w){return exp(-sq(x/w));}
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float noise(vec2 p){vec3 r=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));r+=dot(r,r.yzx+33.33);return fract((r.x+r.y)*r.z);}
float stripe(float x,float a,float b){return smoothstep(a,b,abs(x));}
`;
const sdfPorts=`
float edgeHole(vec3 p){
 vec2 u=vec2(p.z,p.y-.812);
 float port=10.;
 if(p.x<0.){
  port=box(u+vec2(8.13,0.),vec2(1.02,.211),.159);
  port=min(port,box(u+vec2(5.57,0.),vec2(.484,.182),.135));
  port=min(port,box(u+vec2(3.765,0.),vec2(.484,.182),.135));
  port=min(port,length(u+vec2(1.778,0.))-.221);
 }else{
  port=box(u+vec2(7.92,0.),vec2(.802,.24),.092);
  port=min(port,box(u+vec2(5.46,0.),vec2(.484,.182),.135));
  port=min(port,box(u+vec2(2.26,0.),vec2(1.403,.091),.07));
 }
 return port;
}
`;
const shader=`
uniform vec3 tint; uniform float spec,gloss;
void main(){
 vec3 n=normalize(N);vec3 v=normalize(cameraPosition-P);
 vec3 r=reflect(-v,n);
 float vn=sat(dot(v,n)),fres=pow(1.-vn,4.);
 float top=smoothstep(.23,.991,n.y);
 float side=1.-abs(n.y);
 vec3 base=tint;
 float grain=noise(gl_FragCoord.xy)-.5;
 float soft=gauss(r.x*1.12+r.z*.26+.265-.1*light,.51);
 float halo=gauss(r.z-.22,.36);
 float rail=gauss(r.y-.44,.19);
 float key=gauss(r.x*.87+r.z*.32+.66,.23);
 float sweep=gauss(r.x+.15*r.z+.08*P.x-.51+.72*light,.39);
 float fill=.36+.17*n.y+.14*side+.078*r.z+.19*soft+.033*sin(P.z*.42+.65*light)+.075*key;
 fill+=.124*sweep+.09*rail;
 float high=gauss(r.y-.72,.022)+gauss(r.y-.17,.036)*.58+gauss(r.y+.32,.023)*.87;
 high+=gauss(r.x+.72,.022)*(.21+.33*top)+gauss(r.z-.48,.055)*.23;
 vec3 c=base*fill*vec3(.955,.986,1.03);
 c+=spec*(vec3(.075,.091,.124)*soft+vec3(.082,.063,.045)*key+vec3(.11,.12,.145)*sweep);
 c+=spec*gloss*vec3(.34,.36,.4)*high*(1.-.9*top);
 c+=spec*(.13+.23*soft+.28*rail)*fres;
 c*=.25+.75*smoothstep(.11,.69,P.y);
 c+=spec*.11*vec3(.42,.59,1.)*desk*top*(1.-smoothstep(-10.,10.,P.z));
 #ifdef COVER
 float a=(P.x*.053-P.z*.022)+r.x*.9+r.z*.15;
 float s1=gauss(a+.73-light*.88,.41);
 float s2=gauss(a-.81+light*.23,.64);
 float s3=gauss(r.x+r.y*.34+P.x*.048-.87+light*.75,.28);
 float softEdge=1.-smoothstep(.83,.999,abs(dot(n,vec3(0.,cos(open),-sin(open)))));
 vec3 satin=vec3(.157,.166,.184)+s1*vec3(.151,.166,.185)+s2*vec3(.084,.099,.112)+s3*vec3(.079,.074,.072);
 satin+=fres*.075+halo*.022-.023*P.z/11.;
 float oblique=gauss(r.y-.17,.114);
 satin+=oblique*(vec3(.079,.052,.029)-.036);
 float bevel=gauss(abs(dot(n,vec3(0.,cos(open),-sin(open))))-.82,.098);
 c=mix(satin,c*.55+high*.054+vec3(.013,.016,.021),softEdge)+bevel*.098*(.52+soft);
 #endif
 #ifdef MARK
 float a=r.x*.51+r.z*.79+P.x*.033+P.z*.064-.42+light*.46;
 float edge=1.-smoothstep(.04,.068,abs(a));
 c=vec3(.023,.03,.039)+(  .127*smoothstep(-.22,.39,a)+.045*edge+.043*gauss(r.y-.4,.3))*vec3(.84,.9,1.);
 c+=.09*gauss(r.z*1.12+r.x+.09*P.z+.5,.12);
 #endif
 #ifdef BASE
 c*=mix(.68,.717,top);
 c+=side*vec3(.067,.083,.099)*gauss(r.y-.13,.12);
 if(abs(P.x)>15.92){
    float h=edgeHole(P);
    if(h<0.)discard;
    c+=.21*(.51+cos(P.y*16.)*.49)*(1.-smoothstep(0.,.02,h));
    c*=.51+.49*smoothstep(.0,.037,h);
 }
 if(P.y>1.22){
    float bed=box(P.xz-vec2(0.,-3.90),vec2(13.67,5.73),.40);
    if(bed<0.)discard;
    c*=.67+.33*smoothstep(.0,.092,bed);
    float pad=box(P.xz-vec2(0.,6.135),vec2(6.78,4.04),.465);
    if(pad<0.)discard;
    c*=.59+.41*smoothstep(0.,.043,pad);
    float a=abs(P.x)-14.77;
    if(abs(a)<.82&&abs(P.z+3.9)<5.57){
       vec2 g=vec2(a,P.z+3.9)/.077;
       float aa=clamp(max(length(dFdx(g)),length(dFdy(g))),.04,1.);
       float dotRadius=length(fract(g+.5)-.5);
       float dots=mix(1.-smoothstep(.192-aa*.43,.23+aa*.43,dotRadius),.15,smoothstep(.45,1.,aa));
       c*=1.-dots*.88;
    }
    c*=.58+.42*smoothstep(-10.99,-8.7,P.z);
 }
 if(abs(P.x)>15.52&&P.y<.64){
    float slot=box(P.yz-vec2(.419,3.),vec2(.066,3.45),.053);
    c*=.165+.835*smoothstep(-.01,.012,slot);
 }
 #endif
 #ifdef CAP
 float h=clamp((P.y-1.15)/.154,0.,1.);
 c*=mix(.41,1.,h);
 c+=.011*h*top+desk*vec3(.013,.023,.047)*top;
 c+=vec3(.048,.05,.056)*gauss(n.y-.86,.14)*(.39+.61*soft)*h;
 #endif
 #ifdef BLACK
 c=base*(.55+.3*soft)+spec*(.042*halo+.08*soft+.19*high+.28*fres);
 #endif
 #ifdef RING
 c=base*(.47+.29*r.y+.39*soft)+high*.42+rail*.09;
 #endif
 c+=grain*min(.021,(c.r+.15)*.046);
 gl_FragColor=vec4(max(vec3(.001),c),1.);
}`;
export const metal=(hex,spec=1,gloss=1,mode='')=>new T.ShaderMaterial({
  uniforms:{...U,tint:{value:new T.Vector3(((hex>>16)&255)/255,((hex>>8)&255)/255,(hex&255)/255)},spec:{value:spec},gloss:{value:gloss}},
  vertexShader:vert,fragmentShader:common+sdfPorts+shader,defines:mode?{[mode]:1}:{}
});
export function painted(tex){
 tex.colorSpace=T.NoColorSpace;
 tex.anisotropy=8;
 return new T.ShaderMaterial({uniforms:{...U,img:{value:tex}},vertexShader:vert,transparent:true,depthWrite:false,
 fragmentShader:common+`
 uniform sampler2D img;
 void main(){
   vec4 a=texture2D(img,st);
   gl_FragColor=vec4(vec3(.88,.905,.96)*(.49+.5*smoothstep(5.2,6.42,t)),min(1.,a.a*1.27));
 }`});
}
