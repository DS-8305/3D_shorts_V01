import {carSize} from '../products/car/body.js';

export function carShots(o) {
  const car=carSize(o),{l,w,h,run,r}=car;
  const initial=o.drive==='roll'?-run:0;
  const body={min:[-l*.526,0,-.54*w],max:[l*.526,h*1.01,.54*w]};
  const active={min:[body.min[0]+initial,0,-.54*w],max:body.max};
  const aim=(label,x,y,z,yaw,el,span)=>({label,focus:[x,y,z],yaw,el,span});
  return {car,drive:o.drive,bounds:active,open:body,active,heroAngle:12,heroYaw:30,
    label:o.drive==='park'?'라이트 점등':'점등과 주행',action:'cruise',actions:{cruise:true},sustained:true,
    orbits:{action:[72,4,6,10],orbit:[-46,8,18,9]},color:[.062,.173,.28],
    sounds:o.drive==='park'?[['ignition',.17]]:[['ignition',.17],['glide',.39]],
    anchors:{full:{label:'전체'},
      surface:aim('전면 라이트',.499*l+initial,.443*h,.201*w,65,6,l*.47),
      detail:aim('앞바퀴',car.axles[1]+initial,r,w*.475,24,9,r*3.3),
      parts:aim('측면 유리',initial,.79*h,.355*w,26,13,l*.59),
      feature:aim('후면 라이트',-.5*l,h*.49,w*.167,-61,12,l*.57),
      brand:aim('전면 엠블럼',.519*l,h*.386,0,89,8,l*.34)}};
}
