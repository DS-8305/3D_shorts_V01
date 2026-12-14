// An analytic thin-lens approximation with a depth-aware aperture gather.
// Motion is reprojected from the second shutter pose. No previous frame
// buffer is read, so an arbitrary seek produces identical pixels.
export const optics=`
#ifdef LIVE
 const int apertureTaps=11;
 const int motionTaps=4;
 #else
 const int apertureTaps=24;
 const int motionTaps=6;
 #endif
varying vec2 uv0;
uniform sampler2D source,depthMap;
uniform mat4 invVP,exposureVP;
uniform vec2 pixel;
uniform float focus,amount,shutterSign,hingeDelta,shutterWidth;


float viewDepth(float z){return 1152./(320.-z*316.4);}
float coc(float d){
  return clamp((abs(d-focus)*focus/max(d,.05))*amount-.34,0.,.013/pixel.y);
}
vec2 velocity(vec2 uv,float z){
 vec4 position=invVP*vec4(uv*2.-1.,2.*z-1.,1.);
 vec3 p=position.xyz/position.w;
 // Everything above the deck belongs to the rotating display assembly.
 if(abs(hingeDelta)>.0000001&&p.y>1.35&&z<.999999){
   vec2 pivot=vec2(1.377,-10.82);
   float a=hingeDelta,s=sin(a),c=cos(a);
   p.yz=pivot+mat2(c,-s,s,c)*(p.yz-pivot);
 }
 vec4 clip=exposureVP*vec4(p,1.);
 vec2 v=(uv-(clip.xy/clip.w*.5+.5))*shutterSign*shutterWidth;
 return v/max(1.,length(v)*85.);
}
void main(){
 vec2 q=uv0-.5;
 float radius=dot(q*vec2(1.65,1.),q*vec2(1.65,1.));
 vec2 uv=uv0+q*.0032*radius;
 float z=texture2D(depthMap,uv).r;
 float d=viewDepth(z);
 vec3 color=texture2D(source,uv).rgb;
 float rad=amount>.001?coc(d):0.;
 vec2 v=velocity(uv,z);
 float span=length(v/pixel);
 // A rotating aperture avoids fixed polygon spokes in out-of-focus highlights.
 if(rad>.28){
   float lod=max(0.,log2(max(1.,rad*.41)));
   vec3 center=textureLod(source,uv,lod).rgb;
   vec3 sum=center*center;float weight=1.;
   vec2 dir=vec2(.79,.6131);
   for(int i=0;i<apertureTaps;i++){
     dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
     float u=(float(i)+.5)/float(apertureTaps);
     vec2 sampleUV=uv+dir*pixel*rad*sqrt(u)+v*(fract(u*7.)-.5);
     float dist=viewDepth(texture2D(depthMap,sampleUV).r);
     float w=.038+.962*smoothstep(.0,rad*.76,coc(dist));
     vec3 tap=textureLod(source,sampleUV,lod).rgb;
     sum+=w*tap*tap;weight+=w;
   }
   color=sqrt(sum/weight);
 }else if(span>.36){
   vec3 sum=color*color;float weight=1.;
   for(int i=0;i<motionTaps;i++){
     float u=(float(i)-.5*float(motionTaps-1))/float(motionTaps-1);
     vec2 p=uv+v*u;
     float diff=abs(d-viewDepth(texture2D(depthMap,p).r));
     float w=1.-.87*smoothstep(.13*d,.62*d,diff);
     vec3 c=texture2D(source,p).rgb;
     sum+=w*c*c;weight+=w;
   }
   color=sqrt(sum/weight);
 }
 // Off-axis separation is subpixel. Highlight diffusion stays subtle
 // around the display bezel and the illuminated key legends.
 vec2 offset=q*radius*.00091;
 vec3 split=vec3(texture2D(source,uv+offset).r,color.g,texture2D(source,uv-offset).b);
 color=mix(color,split,.39*(1.-smoothstep(0.,1.9,rad)));
 vec3 halo=textureLod(source,uv,max(1.,log2(.013/pixel.y))).rgb;
 vec3 gleam=textureLod(source,uv,max(1.,log2(.004/pixel.y))).rgb;
 color+=max(halo-.21,vec3(0.))*.091+max(gleam-.39,vec3(0.))*.064;
 color*=1.-.29*radius*radius;
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
 color+=grain*(.005+.009*smoothstep(.09,.36,color.g));
 gl_FragColor=vec4(color,1.);
}`;
