import * as T from 'three';
import {mesh} from '../../engine/geometry.js';
import {surface,mix,points,pipe} from '../shared/surface.js';
import {sectionAt,fascia,deckPoint} from './body.js';

export const carFinish={paint:.129,glass:.050};

export function finishes(ctx,o) {
  const sweep={value:0},power={value:0};
  const material=(color,gloss,width=.11,emission=0,glass=false)=>new T.ShaderMaterial({
    transparent:glass,depthWrite:!glass,side:T.DoubleSide,
    uniforms:{tint:{value:new T.Color(color).convertLinearToSRGB()},sweep,power,
      gloss:{value:gloss},width:{value:width},lamp:{value:emission},
      panel:ctx.uniforms.light,accent:ctx.uniforms.lightTint},
    vertexShader:`
      varying vec3 P,N;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        P=p.xyz;
        N=vec3(vec4(normalMatrix*normal,0.)*viewMatrix);
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 P,N;
      uniform vec3 tint,accent;
      uniform float gloss,width,panel,lamp,power,sweep;
      float band(float x,float w){return exp(-x*x/(w*w));}
      void main(){
        vec3 v=normalize(cameraPosition-P),n=normalize(N)*(gl_FrontFacing?1.:-1.);
        vec3 r=reflect(-v,n);
        float y=r.y+.15*r.x;
        float rim=pow(1.-abs(dot(n,v)),3.);
        float curve=smoothstep(-.28,.83,y);
        float highlight=band(y-.32-.09*panel,width)+.63*band(y-.76,width*.46);
        float sweepX=(sweep-.5)*2.65;
        float scan=band(P.x*.042+r.x*.52+sweepX,.112);
        float stripe=band(y+.15,.072)+.6*band(r.x-.57-.17*panel,width);
        float soft=.36+.34*max(0.,dot(n,normalize(vec3(.76,.91,.38))))+.25*n.y;
        vec3 c=tint*(soft+.33*curve+.24*scan);
        c*=.68+.32*smoothstep(0.,3.1,P.y);
        c+=gloss*(vec3(.108,.16,.217)*curve+accent*(.22*highlight+.095*stripe+.245*scan)+rim*.24);
        c+=gloss*.10*band(y-.18,.025);
        if(lamp>0.)c+=power*lamp*vec3(.77,.97,1.14);
        if(lamp<0.)c+=vec3(.58,.022,.01)*(.58+.42*power);
        c=min(c,vec3(.85))+.15*(1.-exp(-max(c-.85,0.)*6.));
        gl_FragColor=vec4(c,${glass?'.77+.21*rim':'1.'});
      }`,
  });
  return {paint:material(o.color,.92,carFinish.paint),glass:material('#192537',.70,carFinish.glass,0,true),
    trim:material('#121925',.29),inner:material('#111620',.05),rim:material(o.rimColor,.81),
    tire:material('#242831',.072),rotor:material('#687483',.29),
    marker:material('#c43d1d',.19),lamp:material('#445564',.15,.03,1),tail:material('#900d13',.22,.06,-1),
    power,sweep};
}

export function addCarTrim(g,p,m,mark) {
  for (const side of [-1,1]) {
    const front=side>0;
    const point=(f,v,off=.06)=>{
      const q=fascia(p,side,f,v);
      q.x+=side*off;
      return q;
    };
    const strip=(mat,w,y,thick,off,curve=0)=>{
      const a=(u,v)=>{
        const f=(u*2-1)*w;
        return point(f,y+curve*f*f+(v-.5)*thick*(1-.3*f*f),off);
      };
      mesh(g,surface(80,5,a,front),mat);
    };
    strip(m.trim,.983,.61,.224,.04,.131);
    strip(m.trim,.964,.178,.265,.044);
    strip(m.rim,.931,.051,.038,.072);
    if (front) {
      strip(m.lamp,.973,.706,.027,.078,.076);
      for (let i=0;i<4;i++) strip(m.rotor,.578,.092+i*.053,.014,.081);
    } else {
      strip(m.tail,.975,.67,.064,.081,.082);
      strip(m.tail,.817,.581,.018,.071,.084);
    }
    for (const sign of [-1,1]) {
      if (front) for (let k=0;k<5;k++) {
        pipe(g,m.lamp,.069,points(9,u=>point(sign*(.528+.083*k+.026*u),.584+.092*u+.011*k,.094)),12);
      }
      const port=points(18,u=>point(sign*(.762+.103*u),.136+.288*u,.081));
      pipe(g,m.trim,.235,port,22);
      pipe(g,front?m.lamp:m.tail,.05,port.map(q=>q.clone().add(new T.Vector3(side*.226,0,0))),23);
    }
    const tag=mesh(g,new T.PlaneGeometry(3.73,.767),mark,side*(p.l*.52+.09),p.h*(front?.298:.349),0);
    tag.rotation.y=side*Math.PI/2;
    // Swept bonnet seams, rocker and two doors.
    pipe(g,m.trim,.038,points(48,u=>deckPoint(p,mix(.757,.983,u),side*(.56+.17*u))),60);
    for (const t of [.302,.484,.687]) {
      pipe(g,m.trim,.026,points(26,v=>{
        const q=sectionAt(p,t-.01*Math.sin(Math.PI*v),.043+.94*v,side);
        q.z+=side*.012;return q;
      }),32);
    }
    for (const t of [.348,.536]) {
      pipe(g,m.trim,.082,points(10,u=>{
        const q=sectionAt(p,t+u*.042,.795,side);
        q.z+=side*.032;return q;
      }),14);
    }
    pipe(g,m.rim,.051,points(36,u=>{
      const q=sectionAt(p,mix(.296,.68,u),.117,side);
      q.z+=side*.041;
      return q;
    }),49);
  }
}
