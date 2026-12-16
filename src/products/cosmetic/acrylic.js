import * as T from 'three';

// Multi-segment faces preserve the undulation between the straight polished
// edges. Sample more densely near each bevel to keep its highlights continuous.
export function shellGeometry(width,height,amount=0) {
  const geo=new T.BoxGeometry(width,height,width,48,64,48);
  const pos=geo.attributes.position;
  const size=new T.Vector3(width,height,width);
  const r=.021*width;
  const low=size.clone().multiplyScalar(-.5).addScalar(r),high=low.clone().negate();
  const p=new T.Vector3(),q=new T.Vector3();
  for(let i=0;i<pos.count;i++){
    p.fromBufferAttribute(pos,i);
    for(const axis of ['x','y','z']) p[axis]=Math.sin(Math.PI*p[axis]/size[axis])*size[axis]/2;
    q.copy(p).clamp(low,high);
    p.sub(q).setLength(r).add(q);
    const u=p.x/width,v=p.y/height+.5,w=p.z/width;
    const a=width*amount*.036*Math.sin(Math.PI*v)**2;
    p.x+=a*(.58*Math.sin(9*v+3*w)+.48*Math.sin(18*v-5*w+4*u));
    p.z+=a*(.85*Math.cos(12*v+4*u+3*w)+.40*Math.cos(19*v+9*u)-.21*Math.sin(27*v-6*u));
    pos.setXYZ(i,p.x,p.y,p.z);
  }
  geo.computeVertexNormals();
  return geo;
}

export function capArt({name}) {
  const c=document.createElement('canvas');
  c.width=1024;c.height=512;
  const g=c.getContext('2d');
  g.textAlign='center';
  g.textBaseline='middle';
  g.fillStyle='white';
  const words=name.trim().split(/\s+/);
  const at=Math.ceil(words.length/2);
  const lines=words.length>1?[words.slice(0,at).join(' '),words.slice(at).join(' ')]:[name];
  g.font='400 93px "Segoe UI", sans-serif';
  lines.forEach((line,i)=>g.fillText(line,512,256+(i-(lines.length-1)*.5)*95,660));
  const art=new T.CanvasTexture(c);
  art.anisotropy=4;
  return art;
}

const vertex=`
varying vec3 Q,localEye,localN,P,N;
void main(){
  Q=position;
  localN=normal;
  P=(modelMatrix*vec4(position,1.)).xyz;
  localEye=(cameraPosition-P)*mat3(modelMatrix);
  N=mat3(modelMatrix)*normal;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`;

const optics=`
varying vec3 Q,localEye,localN,P,N;
uniform vec3 pigment;
uniform float light,width,height,matte,white;
uniform sampler2D art;
float bell(float x,float w) {float d=x/w;return exp(-d*d);}
float sat(float f){return clamp(f,0.,1.);}
float noise21(vec2 p){
  vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
// An analytic set of luminous cards and flags, reflected about the surface normal.
vec3 studio(vec3 r){
  float a=atan(r.x,r.z),h=r.y;
  float key=a+.96-.65*light+h*.24;
  float strips=.65*bell(key,.26)+.52*bell(key+.31,.036)+.81*bell(a-1.31-.15*h,.14);
  strips+=.7*bell(a+2.31,.055)+.85*bell(a-2.61,.29)+.53*bell(h-.68,.12);
  float flags=.64*bell(a+1.62,.19)+.53*bell(a-1.85,.34)+.39*bell(a-.49,.11);
  return vec3(.61,.56,.58)+.18*h+strips*vec3(1.,.98,1.)-flags+.13*white;
}
float silver(float angle,float row) {
  float a=angle+light*.27;
  float brush=(noise21(vec2(floor(angle*880.),floor(row*9.)))-.5)*.056;
  float s=.64+.14*cos(a*5.)+.15*sin(a*9.)+.07*sin(16.*a);
  s+=.36*bell(a+.45,.33)+.4*bell(a-.45,.22)-.44*bell(a+.09,.16);
  s+=.38*bell(a+1.4,.20)-.26*bell(a-.95,.1)+brush;
  return mix(s,.72+.12*sin(a*3.)+brush,matte);
}`;

// Intersect the bent eye ray with a finite cylinder inside the actual outer
// mesh. Use its hit point for curved printing, the pigment well and end faces.
const fragment=optics+`
void main(){
  vec3 ray=normalize(-localEye),n=normalize(localN);
  vec3 worldV=normalize(cameraPosition-P),normalW=normalize(N);
  float fres=pow(1.-sat(dot(normalW,worldV)),4.);
  vec3 rd=refract(ray,n,1./1.49);
  vec3 q=Q/width;
  float hh=.5*height/width;
  float ny=q.y/(2.*hh)+.5;
  vec3 refl=studio(reflect(-worldV,normalW));
  float side=max(abs(q.x),abs(q.z));
  float along=min(abs(q.x),abs(q.z));
  float lip=min(hh-abs(q.y),.5-along);
  if(abs(n.y)>.7) lip=.5-side;
  float band=bell(lip-.024,.008)+.5*bell(lip-.046,.006);
  float shine=bell(lip-.009,.008)+.7*bell(lip-.031,.0035);
  float led=bell(lip-.095-.055*sin(11.*ny+rd.x*5.),.038);
  vec3 surface=vec3(.84,.806,.85)+.32*(refl-.68)+.18*led;
  float alpha=.36+.16*led+.17*white;
  #ifdef CAP
    float radius=.391;
    vec2 ends=vec2(-hh+.044,hh-.081);
  #else
    float radius=.238;
    vec2 ends=vec2(-hh+.161,hh-.015);
  #endif
  float a=max(dot(rd.xz,rd.xz),.00001),b=dot(q.xz,rd.xz);
  float disc=b*b-a*(dot(q.xz,q.xz)-radius*radius);
  float t=(-b-sqrt(max(0.,disc)))/a;
  vec3 hit=q+rd*t;
  float dy=abs(rd.y)<.0001?.0001:rd.y;
  float tEnd=((dy>0.?ends.x:ends.y)-q.y)/dy;
  vec3 last=q+rd*tEnd;
  bool endFace=tEnd>0. && length(last.xz)<radius;
  if(disc>0. && ((hit.y>ends.x && hit.y<ends.y && t>0.) || endFace)) {
    if(endFace) hit=last;
    float y=(hit.y-ends.x)/(ends.y-ends.x);
    float yaw=atan(hit.x,hit.z);
    float theta=atan(ray.x,-ray.z);
    float f=yaw+theta;
    #ifdef CAP
      float metal=.9*silver(f,y)+.03;
      if(y<.083) metal=.76+.17*sin(2.*yaw*96.)+.17*cos(12.*f);
      metal-=.25*bell(y-.081,.008)+.27*bell(y-.98,.008);
      surface=vec3(metal)*vec3(.977,.982,1.)+.044*refl;
      vec2 uv=vec2(.5+yaw*.405,(y-.5)*1.45+.45);
      if(!endFace && all(greaterThan(uv,vec2(0.))) && all(lessThan(uv,vec2(1.)))) {
        float ink=texture2D(art,uv).a;
        surface=mix(surface,vec3(.057,.044,.058),ink*.94);
      }
      if(endFace) surface=vec3(.72,.71,.73)+.18*cos(yaw*2.)-.14*bell(length(hit.xz)-.34,.018);
    #else
      float flow=sin(9.*f+22.*y+.68*sin(28.*y+7.*f));
      float path=sat(cos(f));
      float beam=.19*bell(f+.53-.29*light+.05*flow,.19)+.085*bell(f-.65,.14);
      beam+=.23*bell(f+.59+.035*flow,.041)*(.4+.6*bell(y-.8,.22));
      vec3 dye=pigment*(.58+.29*path+.032*flow+.039*cos(y*17.-f*6.));
      dye+=vec3(1.,.71,.79)*(beam*.56+.058*bell(y-.56,.4));
      dye*=1.-.27*bell(y-.01,.032)-.28*bell(y-.989,.048);
      surface=endFace?pigment*.68:dye;
    #endif
    alpha=.995;
  } else {
    // Internal reflections along the return face and the thick clear base.
    float edge=1.-smoothstep(.014,.088,.5-along);
    float path=sin((along+.06*ny+.14*rd.x)*56.+4.*rd.z);
    float ghost=bell(along-.418-.027*sin(ny*11.+rd.x*5.),.035);
    surface+=vec3(.15,.16,.175)*path*edge;
    surface=mix(surface,pigment*.86,ghost*(.18+.55*abs(ray.x)));
    surface+=.29*bell(along-.364,.026)-.31*bell(along-.453,.009);
    float card=bell(along-.325-.045*sin(8.*ny+3.*rd.x),.028);
    float flag=bell(along-.38-.053*cos(8.*ny+rd.x*6.),.011);
    surface+=.21*card-.28*flag;
    alpha+=.37*edge+.46*ghost+.24*abs(n.y)+.24*(card+flag);
    if(q.y<ends.x) {
      float groove=bell(q.y-ends.x+.018,.012);
      surface+=groove*(pigment-.77)+.17*cos(104.*q.y);
      alpha+=.27;
    }
  }
  float reflection=.043+.42*fres+.22*shine+.09*led;
  vec3 result=mix(surface,refl,sat(reflection));
  #ifndef CAP
    // A narrow strip box rolls across the curved front as the camera moves.
    vec3 reflected=reflect(-worldV,normalW);
    float sx=reflected.x+.29-.55*light+.05*sin(12.*ny);
    float sy=reflected.y+.12-.22*ny;
    float flash=bell(sx,.054)*bell(sy,.087)*bell(ny-.54,.32);
    float line=bell(sx-.086,.013)*bell(sy,.21)*bell(ny-.42,.24);
    float highlight=(.41*flash+.24*line)*smoothstep(.013,.04,lip);
    result+=vec3(1.,.963,.96)*highlight;
    alpha+=highlight;
  #endif
  result+=.34*shine-.47*band+.075*fres;
  float bevel=bell(lip-.017,.009);
  result-=.39*bevel*(1.-sat(.7*refl.g));
  result-=.075*bell(lip-.049,.022);
  result+=vec3(.09,-.02,-.045)*sin(lip*180.)*band;
  gl_FragColor=vec4(result,sat(alpha+.68*band+.6*shine+fres*.85));
}`;

export function acrylic(context,options,height,art,cap=false) {
  return new T.ShaderMaterial({
    transparent:true,depthWrite:true,
    defines:cap?{CAP:1}:{},
    uniforms:{
      art:{value:art},pigment:{value:new T.Color(options.color).convertLinearToSRGB()},
      height:{value:height},width:{value:options.widthMm/10},
      white:{value:Number(context.project.direction.background==='white')},
      light:context.uniforms.light,matte:{value:Number(options.finish==='matte')},
    },
    vertexShader:vertex,fragmentShader:fragment,
  });
}

export function detailMaterial(context,color,style,neck) {
  return new T.ShaderMaterial({
    defines:{[style]:1},side:T.DoubleSide,
    uniforms:{light:context.uniforms.light,neck:{value:neck},
      pigment:{value:new T.Color(color).convertLinearToSRGB()}},
    vertexShader:vertex,
    fragmentShader:optics+`
      uniform float neck;
      void main() {
        vec3 n=normalize(N),v=normalize(cameraPosition-P);
        float rim=1.-sat(dot(n,v));
        float k=dot(n,normalize(vec3(-.55,.53,.64)))*.5+.5;
        vec3 r=reflect(-v,n);
        vec3 col=vec3(.63+.41*k)+.11*rim;
        #ifdef STEEL
          col=studio(r)*.84+.19;
        #else
          if(P.y<neck) discard;
          #ifdef FLOCK
            float grain=noise21(floor(122.*Q.xy+33.*Q.z));
            float pile=noise21(floor(288.*Q.xy+135.*Q.z));
            vec3 h=normalize(v+normalize(vec3(.65,.36,1.)));
            float gloss=pow(max(0.,dot(n,h)),64.);
            float wet=pow(max(0.,dot(n,normalize(v+vec3(-.35,.35,.67)))),36.);
            float fiber=noise21(floor(vec2(Q.x*193.+Q.y*57.,Q.y*89.+Q.z*182.)));
            col=pigment*vec3(.86,.52,.68)*(.27+.47*k+.17*grain+.1*pile+.11*fiber);
            col+=vec3(1.,.82,.85)*(.68*gloss+.05*rim+.107*grain*pile+.29*wet);
          #else
            col*=vec3(.89,.862,.84)*(.96-.24*rim);
          #endif
        #endif
        gl_FragColor=vec4(col,1.);
      }`,
  });
}
