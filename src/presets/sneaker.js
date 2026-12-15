import {sampleSneaker} from '../products/sneaker/actions.js';

export function sneakerShots(o) {
  const l=o.lengthMm/10,h=o.heightMm/10,w=o.widthMm/10,pair=o.pairs==='pair';
  const target=(label,t,y,z,yaw,el,span,opened=false)=>{
    const a=sampleSneaker(o,opened?1:0).at(-1),s=Math.sin(a.yaw),c=Math.cos(a.yaw);
    return {label,focus:[a.x+c*l*t+s*w*z,h*y,-s*l*t+c*w*z],yaw:yaw+a.yaw*180/Math.PI,el,span:l*span};
  };
  const box=(x,z)=>({min:[-x,0,-z],max:[x,h*1.10,z]});
  const rest=pair?box(w*1.31+l*.060,l*.527+w*.09):box(l*.50+w*.17,l*.16+w*.55);
  const turn=pair?rest:box(Math.hypot(l*.501,w*.55),Math.hypot(l*.501,w*.55));
  return {action:'stride',actions:{stride:true},label:pair?'한 켤레 공개':'측면 공개',sustained:true,
    shoeOptions:o,bounds:turn,active:turn,open:rest,heroAngle:pair?53:23,heroYaw:pair?0:5,
    orbits:pair?{action:[-10,4,35,61],orbit:[-5,4,61,50]}:{action:[4,19,37,18],orbit:[76,4,33,18]},
    color:[.29,.151,.081],sounds:[['swish',.18],['land',.81]],
    anchors:{full:{label:'전체'},surface:target('밑창과 앞코',.282,.25,-.397,138,16,.57),
      detail:target('직조와 끈',.04,.73,0,82,62,.46),
      parts:target('뒤꿈치',-.40,.5,-.26,-128,22,.47),
      feature:target('봉제선',.072,.60,-.25,128,47,.48,true),
      brand:target('안창 각인',-.28,.39,0,90,80,.45,true)}};
}
