import {coating} from '../packaging/material.js';

function textile(ctx,color,kind) {
  const mat=coating(ctx,color,.035);
  mat.defines[kind]=1;
  mat.vertexShader='varying vec3 localPos;\n'+mat.vertexShader.replace('vec4 world=', 'localPos=position;vec4 world=');
  mat.fragmentShader='varying vec3 localPos;\n'+mat.fragmentShader;
  // Fade small stitches before their period falls below a pixel.
  mat.fragmentShader=mat.fragmentShader.replace('vec3 bright=',`
    vec2 q=vec2(localPos.x+.42*localPos.z,localPos.y-.68*localPos.z);
    vec2 thread=q*vec2(5.8,7.1);
    float density=max(length(dFdx(thread)),length(dFdy(thread)));
    float closeup=1.-smoothstep(.18,.55,density);
    float knit=sin(thread.x*6.283+sin(thread.y*3.14))*cos(thread.y*6.283);
    float fill=sin(thread.x*2.5+thread.y*.6)*cos(thread.y*2.75);
    c=base*(.44+.46*max(0.,dot(n,normalize(vec3(-.46,.92,.71))))+.19*n.y)
      +.037*key+.036*edge+.026*sky;
    #ifdef KNIT
      c*=1.+.14*closeup*knit+.061*fill*(1.-smoothstep(.44,1.,density));
      c*=1.-.17*(1.-smoothstep(.06,.24,length(fract(thread*.46)-.5)))*closeup;
    #endif
    #ifdef FOAM
      c+=.034*sin(12.*localPos.y+3.*sin(localPos.x*.42))+.028*closeup*knit;
    #endif
    #ifdef RUBBER
      float zig=fract((localPos.x+abs(mod(localPos.z+1.,2.)-1.)*.63)*1.32);
      float tread=smoothstep(.04,.18,zig)*(1.-smoothstep(.87,1.,zig));
      float island=1.-smoothstep(.22,.31,abs(localPos.x*.135-floor(localPos.x*.135+.5)));
      c*=.86+.14*tread;
      if(n.y<-.6){
        c=base*(.71+.33*tread)+vec3(.064)*tread;
        c+=vec3(.72,.265,.05)*island*step(abs(localPos.z),1.21)*tread;
      }
    #endif
    vec3 bright=`);
  return mat;
}
export function fabric(ctx,o) {
  const cloth=(c,k='KNIT')=>textile(ctx,c,k);
  return {upper:cloth(o.color),lining:cloth('#253241'),dark:cloth('#1a2635','SUEDE'),
    piping:cloth('#9aafa9','SUEDE'),foam:cloth('#f4f1dc','FOAM'),rubber:cloth('#253543','RUBBER'),
    accent:cloth(o.accentColor,'SUEDE'),lace:cloth(o.laceColor),metal:coating(ctx,'#8f9ba3',.46)};
}
