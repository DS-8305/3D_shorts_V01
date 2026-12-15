import * as T from 'three';
import { lathe, ring, disc } from '../packaging/shapes.js';

export function bottleSize(options) {
  const radius=options.widthMm/20,h=options.heightMm/10;
  const inner=radius*.888,base=h*.093,shoulder=h*.625;
  return {radius,inner,base,shoulder,h,level:base+(shoulder-base)*options.fill/100,neckTop:h*.758};
}

// A closed wall with a turned lip, a clear foot and an inner surface.
// Shading approximates studio cards and absorption, without screen-space
// refraction or a dependency on scene draw order.
function glass(context,color,liquid,{radius,level,h}) {
  const {light,lightTint,keyLight}=context.uniforms;
  return new T.ShaderMaterial({
    transparent:!liquid,depthWrite:liquid,side:liquid ? T.FrontSide : T.DoubleSide,
    defines:{...(liquid?{LIQUID:1}:{}),...(context.quality==='preview'?{SIMPLE:1}:{})},
    uniforms:{light,lightTint,keyLight,
      tint:{value:new T.Color(color).convertLinearToSRGB()},
      white:{value:Number(context.project.direction.background==='white')},
      extent:{value:new T.Vector3(radius,level,h)},
    },
    vertexShader:`
      varying vec3 P,N,Q;
      void main(){
        Q=position;
        vec4 world=modelMatrix*vec4(position,1.);
        P=world.xyz;
        N=vec3(vec4(normalMatrix*normal,0.)*viewMatrix);
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`
      uniform float keyLight,light,white;
      uniform vec3 tint,lightTint,extent;
      varying vec3 P,N,Q;
      float band(float x,float w){return exp(-x*x/(w*w));}
      void main() {
        vec3 n=normalize(N),v=normalize(cameraPosition-P);
        float facing=abs(dot(n,v));
        float rim=pow(1.-min(1.,facing),2.4);
        vec3 r=reflect(-v,n);
        float a=atan(r.x,r.z);
        float key=band(a+.98-.55*light+keyLight*.18,.28);
        float cards=key+.89*band(a-1.41,.14)+.66*band(a+2.37,.09);
        float shade=band(a+1.96,.28)+band(a-1.96,.26);
        #ifndef SIMPLE
          cards+=.34*band(a+.57-.55*light+keyLight*.18,.048)+.65*band(a-2.59,.052);
          cards+=.48*band(r.y-.69,.13);
        #endif
        float y=Q.y/extent.z;
        #ifdef LIQUID
          float path=1.45-.69*facing+.34*band(y-.144,.067);
          vec3 syrup=exp(-path*(1.-tint)*2.13);
          vec3 c=syrup*(.66+.30*white+.38*band(y-.21,.20))+.12*tint;
          c+=.22*lightTint*cards+.14*rim;
          float surface=band((Q.y-extent.y)/extent.z,.004);
          c=mix(c,tint*.94+.21*lightTint,.68*max(0.,n.y));
          c+=.28*surface+.21*band(y-.108,.018);
          gl_FragColor=vec4(c,1.);
        #else
          float foot=band(y-.051,.044);
          float inner=1.-smoothstep(.89,.99,length(Q.xz)/extent.x);
          float line=band(y-.088,.006)+band(y-.018,.006)+band(y-.65,.008);
          float dark=shade+.43*rim+.32*inner;
          vec3 c=mix(vec3(.63,.73,.78),vec3(.16,.10,.095),white);
          c+=lightTint*(cards*.83+line*.53+foot*.14)-dark*.44;
          c+=tint*.19*foot;
          float alpha=.07+.32*rim+.38*shade+.50*cards+.38*line+.19*foot+.31*abs(n.y);
          if (!gl_FrontFacing) alpha*=.49;
          gl_FragColor=vec4(c,clamp(alpha,0.,.88));
        #endif
      }`,
  });
}

export function buildBottle(root,context,options,s) {
  const {radius:r,inner:i,h,base,neckTop,shoulder,level}=s;
  root.scale.z=options.depthMm/options.widthMm;
  const wall=lathe(root,[
    [0,.013*h],[.77*r,.013*h],[.858*r,0],[.935*r,.003*h],[.98*r,.012*h],[r,.035*h],
    [r,.603*h],[r*.994,.635*h],[r*.963,.654*h],[r*.90,.668*h],[r*.76,.68*h],
    [r*.35,.692*h],[r*.285,.71*h],[r*.285,neckTop],[r*.22,neckTop],[r*.22,.678*h],
    [i*.80,.65*h],[i*.96,.641*h],[i,shoulder],[i,base],[i*.84,base-.008*h],[0,base-.008*h],
  ],glass(context,options.color,false,s));
  wall.renderOrder=2;
  let liquid;
  if (level>base) {
    const m=glass(context,options.color,true,s);
    const meniscus=Math.min(.006*h,(level-base)*.32);
    liquid=lathe(root,[[0,base],[i*.965,base],[i*.985,base+meniscus*.5],
      [i*.985,level],[i*.954,level-meniscus],[i*.78,level-meniscus],[0,level-meniscus]],m);
  }
  return {wall,liquid};
}

export function stopper(root,s,metal,dark) {
  const {radius:r,neckTop:y,h}=s;
  disc(root,r*.32,y-.024*h,.048*h,metal);
  ring(root,r*.308,y-.042*h,.009*h,dark);
  disc(root,r*.155,y+.035*h,.07*h,metal);
  disc(root,r*.208,y+.074*h,.055*h,dark);
  const nozzle=disc(root,Math.min(.013*h,.067*r),0,.012*r,metal);
  nozzle.rotation.x=Math.PI/2;
  nozzle.position.set(0,y+.074*h,.208*r);
  const aperture=disc(root,nozzle.geometry.parameters.radiusTop*.46,0,.005*r,dark);
  aperture.rotation.x=Math.PI/2;
  aperture.position.set(0,y+.074*h,.216*r);
  const lid=new T.Group();
  root.add(lid);
  const cap=lathe(lid,[[0,.123*h],[r*.35,.123*h],[r*.35,0],[r*.422,0],
    [r*.441,.009*h],[r*.441,.219*h],[r*.431,.235*h],[r*.40,.241*h],[0,.241*h]],dark);
  cap.material.side=T.DoubleSide;
  ring(lid,r*.439,.021*h,.006*h,metal);
  disc(lid,r*.412,.212*h,.012*h,metal);
  ring(lid,r*.393,.239*h,.002*h,metal);
  return lid;
}
