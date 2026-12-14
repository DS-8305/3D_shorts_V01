import * as T from 'three';
export const U={t:{value:0},light:{value:0},desk:{value:0},open:{value:0},mirror:{value:0},legends:{value:null},grainMap:{value:null},emission:{value:null},keyMirror:{value:null},viewport:{value:new T.Vector2()},section:{value:0}};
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
uniform float t,light,desk,open,mirror,section;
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
// Mipmapped, object-space grain. R represents fine anodising, G the
// elongated brushing. UVs remain attached to the metal during the hinge move.
export function finishMap(){
 const size=512,data=new Uint8Array(size*size*4);
 let seed=237715;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed>>>24};
 for(let j=0;j<size;j++){
   const bias=random();
   for(let i=0;i<size;i++){
     const index=4*(j*size+i);
     data[index]=random();data[index+1]=.63*bias+.37*random();
     data[index+2]=random();data[index+3]=255;
   }
 }
 const tex=new T.DataTexture(data,size,size);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
 tex.generateMipmaps=true;tex.anisotropy=4;tex.needsUpdate=true;
 return tex;
}
const shader=`
uniform sampler2D legends,grainMap,emission;
uniform vec3 tint;uniform float spec,gloss;
float rect(float a,float w,float falloff){return 1.-smoothstep(w,w+falloff,abs(a));}
// A rectangular emitter projected onto the reflection vector. Tangent and
// bitangent have different edge spreads, as on a machined surface.
float panel(vec3 r,vec3 center,vec2 size,vec2 rough){
 vec3 dir=normalize(center);
 vec3 ax=normalize(cross(dir,vec3(-.13,1.,.19)));
 vec3 ay=cross(dir,ax);
 float z=dot(r,dir);
 vec2 hit=vec2(dot(r,ax),dot(r,ay))/max(z,.04);
 return smoothstep(.08,.33,z)*rect(hit.x,size.x,rough.x)*rect(hit.y,size.y,rough.y);
}
// Irradiance sampled from the rendered screen, with an additional, sharper
// reflection obtained by intersecting the eye ray with the moving display.
vec3 screenLight(vec3 pos,vec3 ray,float clarity){
 if(desk<=.0005||mirror>.5)return vec3(0.);
 vec3 pivot=vec3(0.,1.377,-10.82);
 vec3 up=vec3(0.,sin(open),cos(open));
 vec3 facing=vec3(0.,-up.z,up.y);
 float distanceZ=max(.0,pos.z-pivot.z);
 vec2 center=vec2(pos.x/36.+.5,.214+.014*distanceZ);
 vec3 ambient=textureLod(emission,center,4.45).rgb;
 vec3 broad=textureLod(emission,vec2(center.x,.47),5.35).rgb;
 float k=dot(pivot-pos,facing)/min(-.001,dot(ray,facing));
 vec3 hit=pos+k*ray-pivot;
 vec2 q=vec2(hit.x/31.03+.5,(dot(hit,up)-.999)/20.5);
 vec2 edge=smoothstep(vec2(-.2),vec2(.05),q)*(1.-smoothstep(vec2(.95),vec2(1.2),q));
 float mask=edge.x*edge.y*step(.0,k)*smoothstep(.0,.05,-dot(ray,facing));
 vec3 sc=textureLod(emission,clamp(q,0.,1.),mix(4.35,2.4,clarity)).rgb;
 vec3 bounce=mix(ambient,broad,.26);
 bounce=pow(max(bounce,vec3(.0)),vec3(1.27));
 vec3 energy=bounce*(.38+.36*exp(-.15*distanceZ))+.74*mask*sc;
 return energy*desk*exp(-.064*distanceZ);
}
void main(){
 vec3 n=normalize(N),v=normalize(cameraPosition-P),r=reflect(-v,n);
 float vn=sat(dot(n,v)),fres=pow(1.-vn,4.);
 float top=smoothstep(.28,.96,n.y),side=1.-abs(n.y);
 vec3 axis=vec3(0.,cos(open),-sin(open));
 vec2 metalUV=P.xz;
 #if defined(COVER) || defined(MARK)
   metalUV=vec2(P.x,dot(P-vec3(0.,1.377,-10.82),vec3(0.,sin(open),cos(open)))-10.82);
 #else
   if(abs(n.x)>.77)metalUV=P.zy;
   if(abs(n.z)>.77)metalUV=P.xy;
 #endif
 vec3 grain=texture2D(grainMap,metalUV*.181).rgb-.5;
 float tooth=texture2D(grainMap,metalUV*vec2(.009,.111)).g-.5;
 float micro=.043*grain.r+.014*tooth+.009*grain.b;
 float rimA=panel(r,vec3(-.95,.68,-.51),vec2(.061,1.34),vec2(.29,.45));
 float rimB=panel(r,vec3(.86,.18,.54),vec2(.035,.98),vec2(.154,.45));
 float white=gauss(r.y-.63,.048)+gauss(r.y+.12,.033)*.48+.59*gauss(r.y-.292,.026);
 float strip=gauss(r.x-.29*r.z+P.x*.031+.76-.36*light,.244);
 float env=.29+.13*n.y+.137*gauss(r.z-.27,.41)+.21*strip+.125*side;
 vec3 c=tint*(env+fres*.22)*vec3(.966,.995,1.019);
 c+=spec*(rimA*vec3(.23,.308,.39)+rimB*vec3(.28,.245,.215));
 c+=spec*gloss*(white*.41+fres*.169+strip*.052);
 #ifdef COVER
   float facing=sat(dot(axis,n));
   float lip=gauss(facing-.794,.118)+.41*gauss(facing-.265,.08);
   float macro=1.-step(.01,abs(section-1.));
   float end=step(8.5,section);
   float a=metalUV.x-.36*metalUV.y+4.5*r.x;
   float b=metalUV.x+.19*metalUV.y;
   float z=metalUV.y+metalUV.x*.062;
   float sun=mix(-13.,13.2,light);
   float cool=gauss(a-sun,6.1+.47*tooth);
   float amber=gauss(b+9.-light*20.,5.2);
   float tall=gauss(a+14.7-light*4.,3.2);
   float stripeA=gauss(a-sun+.74,1.43);
   float blue=mix(.069,.229,cool);
   vec3 coat=vec3(.099,.106,.12)+blue*vec3(.73,.84,1.);
   coat+=amber*vec3(.12,.113,.104)+tall*vec3(.032,.041,.05);
   coat+=stripeA*vec3(.022,.024,.027);
   coat+=vec3(.055,.061,.068)*gauss(z+8.,4.2);
   coat+=vec3(.14,.16,.18)*gauss(z+13.-28.*light,3.2)*end*smoothstep(.0,.55,light);
   coat*=.81+.32*gauss(z-.41*metalUV.x,14.);
   coat+=vec3(.015,.019,.023)*top+fres*.103;
   coat+=.069*rimA+.029*rimB;
   coat+=macro*(gauss(a+6.-13.*light,3.2)*vec3(.181,.192,.21)-.041);
   coat+=micro*(1.+.82*macro)+.011*grain.g;
   vec3 bevel=c*.8+lip*vec3(.096,.108,.126)+.11*gauss(facing-.97,.044);
   c=mix(bevel,coat,smoothstep(.85,.999,facing));
 #endif
 #ifdef MARK
   float bevel=1.-smoothstep(.74,.996,abs(dot(axis,n)));
   float motion=mix(-2.12,2.9,light);
   float h=metalUV.x*.8+.32*metalUV.y-motion;
   float blueRibbon=rect(h+.77,.344,.095);
   float ink=smoothstep(-.15,.16,h-.96);
   c=vec3(.012,.017,.024)+vec3(.051,.071,.097)*ink;
   c+=blueRibbon*vec3(.067,.097,.13)*(.5+.68*gauss(metalUV.y,1.73));
   c+=gauss(h-.11,.056)*vec3(.139,.169,.196);
   c+=bevel*(.07+.58*white+.28*rimA+.27*rimB);
   c+=.021*panel(r,vec3(.34,.79,.72),vec2(.28,.77),vec2(.35,.54));
 #endif
 #ifdef BASE
   float trim=gauss(n.y-.82,.15);
   float lower=gauss(n.y+.53,.051);
   float streak=gauss(P.x-.183*P.z+11.-22.*light,5.6);
   float cutLight=gauss(P.z+10.-9.4*light,4.1);
   vec3 anodised=vec3(.208,.221,.241)+.088*streak+.043*gauss(P.x+10.,7.)+.076*rimA;
   float hingeAO=.38+.62*smoothstep(-11.05,-7.8,P.z);
   float lidShadow=1.-smoothstep(0.,1.48,open);
   anodised*=hingeAO*(1.-.63*lidShadow);
   anodised+=screenLight(P,r,.34)*.7;
   vec3 rimTint=(vec3(.131,.143,.163)+.086*cutLight+.034*streak+.083*gauss(r.z,.29));
   rimTint+=.18*lower+.139*trim+.23*rimA+.24*rimB+white*.142;
   if(P.z>10.57)rimTint*=1.-.297*(1.-smoothstep(3.06,3.72,abs(P.x)))*smoothstep(.97,1.21,P.y);
   rimTint*=.41+.59*smoothstep(-.985,-.17,n.y);
   c=mix(rimTint,anodised,smoothstep(.82,.999,n.y));
   c+=micro*1.1;
   if(abs(P.x)>15.92){
     float h=edgeHole(P);
     if(h<0.)discard;
     float glint=gauss(h-.016,.007);
     c*=.28+.72*smoothstep(.0,.045,h);
     c+=glint*(.15+.19*gauss(P.y-.609,.092)+.11*cutLight);
   }
   if(P.y>1.22){
     float bed=box(P.xz-vec2(0.,-3.90),vec2(13.67,5.73),.40);
     if(bed<0.)discard;
     c*=.42+.58*smoothstep(.0,.129,bed);
     c+=.11*gauss(bed-.038,.018);
     float pad=box(P.xz-vec2(0.,6.135),vec2(6.78,4.04),.465);
     if(pad<0.)discard;
     c*=.4+.6*smoothstep(.0,.076,pad);
     c+=.115*gauss(pad-.031,.015);
     float a=abs(P.x)-14.77;
     if(abs(a)<.82&&abs(P.z+3.9)<5.57&&n.y>.97){
       vec2 g=vec2(a,P.z+3.9)/.077;
       float aa=clamp(max(length(dFdx(g)),length(dFdy(g))),.04,1.);
       vec2 q=fract(g+.5)-.5;
       float dr=length(q);
       float dots=mix(1.-smoothstep(.226-aa*.43,.245+aa*.43,dr),.19,smoothstep(.45,1.,aa));
       c*=1.-dots*.93;
       c+=.1*gauss(dr-.272,.035)*max(.0,q.y*4.)*(1.-aa);
     }
   }
   if(abs(P.x)>15.52&&P.y<.64){
     float slit=box(P.yz-vec2(.419,3.),vec2(.066,3.45),.053);
     c*=.12+.88*smoothstep(-.01,.014,slit);
   }
 #endif
 #ifdef PAD
   float k=gauss(P.x-.183*P.z+11.-22.*light,5.6);
   c=(vec3(.211,.221,.24)+k*.074+.025*rimA+micro*.53)*(.75+.25*top);
   c+=screenLight(P,r,.8)*.92;
   c*=.48+.52*smoothstep(.02,1.56,open);
 #endif
 #if defined(CAP) || defined(SENSOR)
   vec3 reflected=screenLight(P,r,.81);
   float lip=gauss(n.y-.91,.081);
   float h=sat((P.y-1.119)/.155);
   float glow=gauss(P.x-11.*light,.94);
   c=vec3(.069,.074,.082)*(.72+.24*top+.41*strip+.37*rimA+.19*rimB);
   c+=vec3(.039,.053,.066)*lip*(.47+.74*rimA+.42*strip)+.046*fres;
   c+=reflected*(.32+.58*fres+.34*lip);
   c+=.048*grain.r+.016*grain.g+gauss(n.y-.666,.04)*.018;
   c*=.47+.53*h;
   #ifdef SENSOR
     c+=.019*top+glow*.069+.109*rimA+.03*strip;
   #else
     vec2 uv=(P.xz-vec2(0.,-3.90))*vec2(110./3072.,-110./1296.)+.5;
     vec2 texel=vec2(.83/4096.,1.15/1728.);
     float cut=texture2D(legends,uv).a;
     float shade=texture2D(legends,uv+texel).a-texture2D(legends,uv-texel).a;
     float on=smoothstep(5.23,5.92,t-P.x*.014)*(1.-smoothstep(18.48,19.13,t));
     float engraved=min(1.,1.16*cut)*smoothstep(.94,.98,n.y);
     c*=1.-max(0.,shade)*.56;
     c+=vec3(.086,.095,.119)*on*(texture2D(legends,uv,2.1).a+.15*lip);
     vec3 inlay=vec3(.37,.396,.45)+on*vec3(.559,.564,.57)-.2*shade;
     c=mix(c,inlay,engraved);
   #endif
 #endif
 #ifdef WELL
   float glow=smoothstep(5.23,5.92,t-P.x*.014)*(1.-smoothstep(18.48,19.13,t));
   c=vec3(.018,.019,.021)+.015*rimA+glow*vec3(.022,.027,.041);
 #endif
 #ifdef BLACK
   c=tint*(.42+.46*strip)+spec*(.069*rimB+.071*rimA+.22*white+.2*fres);
 #endif
 #ifdef RING
   c=tint*(.39+.34*r.y+.31*strip+.18*rimA)+white*.32+rimA*.17+.15*rimB+.03*grain.r;
   c+=vec3(.19,.21,.23)*gauss(P.x-8.-6.8*light,.336);
 #endif
 c*=.22+.78*smoothstep(.079,.566,P.y);
 gl_FragColor=vec4(clamp(c,vec3(.002),vec3(1.)),1.);
}`;
export const metal=(hex,spec=1,gloss=1,mode='')=>new T.ShaderMaterial({
  uniforms:{...U,tint:{value:new T.Vector3(((hex>>16)&255)/255,((hex>>8)&255)/255,(hex&255)/255)},spec:{value:spec},gloss:{value:gloss}},
  vertexShader:vert,fragmentShader:common+sdfPorts+shader,defines:mode?{[mode]:1}:{}
});
