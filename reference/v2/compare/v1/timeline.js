export const FPS=60, FRAMES=1246, DURATION=FRAMES/FPS;
export const wrap=t=>((t%DURATION)+DURATION)%DURATION;
export const clamp=x=>Math.min(Math.max(x,0),1);
export const mix=(a,b,t)=>a+(b-a)*t;
export function ease(a,b,t){let u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
export function silk(a,b,t){let u=clamp((t-a)/(b-a));return u*u*u*(10+u*(6*u-15))}
function travel(a,b,t,linear=.35){return mix(ease(a,b,t),clamp((t-a)/(b-a)),linear)}
export const cuts=[0,2.72,3.96,7.69,8.79,14.42,18.39,DURATION];
export function shot(time){
 const t=wrap(time);
 const lid=106*(silk(3.82,5.93,t)-silk(18.47,19.89,t));
 let focus=[0,.9,0],yaw=150,el=39,dist=61,fov=27,aperture=0,focusOffset=0;
 const part=cuts.findIndex((a,i)=>t>=a&&t<cuts[i+1]);
 switch(part){
 case 0:{
   let u=travel(0,2.72,t,.155);
   yaw=150-36*u; el=41-17*u; dist=73-20*u; fov=27;
   focus=[0,-1.85+.27*u,2.0*u];break;
 }
 case 1:{
   let u=travel(2.72,3.96,t,.8);
   yaw=-68-7*u;el=12-9*u;dist=16.52-1.15*u;fov=18;
   focus=[-15.97,.80,-5.73+1.28*u]; aperture=1.65;focusOffset=.025;break;
 }
 case 2:{
   let u=travel(3.96,7.69,t,.42),o=ease(4.17,5.45,t);
   yaw=-64+56*u;el=19.5+3.7*Math.sin(u*3.14)-6*u;
   dist=67+42*o-19*ease(5.6,7.85,t); fov=22;
   focus=[0,1.38+8.04*o-.62*ease(6.15,7.64,t),-4.7*ease(5.35,7.77,t)];break;
 }
 case 3:{
   let u=travel(7.69,8.79,t,.7);
   yaw=52-11*u;el=29+15*u;dist=14.4+.8*u;fov=20;
   focus=[8.6+3.78*u,1.285,-8.04+.39*u];aperture=3.55;
   focusOffset=1.18-2.15*u;break;
 }
 case 4:{
   let u=ease(8.79,10.48,t),v=ease(10.48,12.15,t),w=travel(12.18,14.15,t,.22);
   yaw=-6+6.4*u+15*v+9*w;el=14-1*u+4.4*v-4*w;
   dist=108-19*u+2*v+38*w;fov=18;
   focus=[0,10.02+.30*u+.58*v-.85*w,-8-5*u+8*w];break;
 }
 case 5:{
   let u=travel(14.42,17.99,t,.23);
   yaw=0;el=5.3-.82*u;dist=128+29*ease(14.43,16.33,t)+2.1*u;fov=13.9;
   focus=[0,9.66+3.68*ease(14.64,15.89,t),-6];break;
 }
 case 6:{
   let u=ease(18.39,19.87,t),v=ease(18.39,19.92,t),w=ease(19.1,DURATION,t);
   yaw=202-23*v-29*w;el=14+26*u+w;
   const arc=ease(18.49,19.07,t)-ease(19.13,19.66,t);
   dist=88-17*u+2*w+5*arc; fov=22+5*w;
   focus=[0,10.1-11.95*u+3.89*arc,-9+9*u];break;
 }}
 let light=t<2.72?ease(0,2.72,t)*1.8:t<18.39?1.6+Math.sin(.96*t):mix(2.6,0,ease(18.39,DURATION,t));
 return {t,part,lid,roll:part===1?.069:0,focus,yaw,el,dist,fov,aperture,focusOffset,light,
   title:ease(15.04,15.61,t)*(1-ease(17.56,18.15,t)),
   power:ease(5.71,6.08,t)*(1-ease(18.4,18.88,t)),desktop:ease(9.21,9.94,t),
   boot:ease(5.98,9.52,t),app:ease(11.01,11.43,t),expand:silk(12.45,13.49,t)};
}
