export const FPS=120, FRAMES=2492, DURATION=FRAMES/FPS;
export const wrap=t=>t>=0&&t<DURATION?t:((t%DURATION)+DURATION)%DURATION;
export const clamp=x=>Math.min(Math.max(x,0),1);
export const mix=(a,b,t)=>a+(b-a)*t;
export function ease(a,b,t){let u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
// Quintic minimum-jerk travel. Lids start and stop with zero angular velocity
// and acceleration. A camera can instead pass through the cut at speed.
export function silk(a,b,t){let u=clamp((t-a)/(b-a));return u*u*u*(10+u*(6*u-15))}
function travel(a,b,t,linear=.35){return mix(silk(a,b,t),clamp((t-a)/(b-a)),linear)}
export const cuts=[0,2.025,2.725,3.96,7.69,8.79,12.56,13.65,14.525,18.39,DURATION];
export const names=['satin','inlay','ports','unfold','keys','desktop','spill','orbit','hero','close'];
export function shot(time){
 const t=wrap(time);
 const lid=106*(silk(3.82,5.93,t)-silk(18.47,19.89,t));
 let focus=[0,.9,0],yaw=150,el=39,dist=61,fov=27,aperture=0,focusOffset=0,roll=0;
 const part=cuts.findIndex((a,i)=>t>=a&&t<cuts[i+1]);
 const a=cuts[part],b=cuts[part+1];
 let u=travel(a,b,t,.66),light=u;
 switch(part){
 case 0:{
   u=ease(a,2.41,t);
   yaw=151-36*u;el=38.5-19.4*u;dist=70-18*u;fov=27;
   focus=[0,-1.72+.69*u,1.7*u];light=ease(0,2.2,t);break;
 }
 case 1:{
   yaw=142+17*u;el=35+13*u;dist=26.3-1.83*u;fov=16.1;
   focus=[-.84+1.61*u,1.725,-.38+.83*u];aperture=2.56;
   focusOffset=-.37+.78*u;roll=-.061*(1.-u);break;
 }
 case 2:{
   yaw=-68-11*u;el=12-9.4*u;dist=16.1-.97*u;fov=18;
   focus=[-15.97,.797,-5.91+1.77*u];aperture=2.38;roll=.073-.046*u;
   focusOffset=.66-1.01*ease(a,b,t);break;
 }
 case 3:{
   u=travel(a,b,t,.55);
   const o=ease(4.17,5.45,t);
   yaw=-66+58*u;el=17.9+4.2*Math.sin(u*Math.PI)-5.15*u;
   dist=66+43*o-18*ease(5.6,7.85,t); fov=22;
   focus=[0,1.35+8.24*o-.80*ease(6.15,7.64,t),-4.7*ease(5.35,7.77,t)];
   light=ease(3.91,6.08,t);break;
 }
 case 4:{
   yaw=54-18*u;el=24+18*u;dist=14.19-1.28*u;fov=19.75;
   focus=[8.27+4.18*u,1.298,-7.7-.53*u];aperture=3.04;
   focusOffset=.57-.38*u;roll=.03-.058*u;break;
 }
 case 5:{
   let v=silk(10.17,12.9,t);u=silk(8.65,10.56,t);
   yaw=-7.8+8.3*u+17*v;el=12+2.3*u+3.7*v;
   dist=108-22*u+8.4*v;fov=18;
   focus=[0,9.74+.72*u+.42*v,-7.4-5.6*u+.51*v];break;
 }
 case 6:{
   yaw=-40+27*u;el=10.6-2.4*u;dist=21.6+4*u;fov=24.7;
   focus=[-4.87+8.82*u,2.37,-6.71];roll=.016-.035*u;
   aperture=1.78;focusOffset=2.14-4.33*ease(a,b,t);break;
 }
 case 7:{
   yaw=43-24*u;el=17.7-7.64*u;dist=116+16*u;fov=18;
   focus=[0,9.88-.23*u,-4.47];break;
 }
 case 8:{
   u=travel(a,18.38,t,.27);
   yaw=0;el=5.92-1.57*u;dist=131+22.5*silk(14.44,16.24,t)+2.28*u;fov=13.9;
   focus=[0,9.56+3.72*silk(14.59,16.07,t),-5.76];break;
 }
 case 9:{
   u=ease(18.39,19.87,t);
   const v=ease(18.39,19.92,t),w=ease(19.1,DURATION,t);
   yaw=202-23*v-28*w;el=14+25*u-.5*w;
   const arc=ease(18.49,19.07,t)-ease(19.13,19.66,t);
   dist=88-17*u-w+5*arc; fov=22+5*w;
   focus=[0,10.1-11.82*u+3.89*arc,-9+9*u];light=1.-w;break;
 }}
 return {t,part,name:names[part],lid,roll,focus,yaw,el,dist,fov,aperture,focusOffset,light,
   title:silk(15.04,15.78,t)*(1-ease(17.72,18.24,t)),
   power:ease(5.68,6.07,t)*(1-ease(18.4,18.88,t)),desktop:ease(9.21,9.94,t),
   boot:ease(5.98,9.52,t),app:silk(10.96,11.48,t),expand:silk(12.27,13.08,t)};
}
// The shutter never looks through an edit. Also used when scrubbing out of order.
export function shutter(s) {
 const before=s.t-cuts[s.part],after=cuts[s.part+1]-s.t;
 const dt=.5/FPS;
 if(before>=dt)return {other:shot(s.t-dt),sign:1};
 if(after>=dt)return {other:shot(s.t+dt),sign:-1};
 return {other:s,sign:0};
}
