import {carShots} from '../presets/car.js';
import {sneakerShots} from '../presets/sneaker.js';
import { wearableShots } from '../presets/wearables.js';
import { productOptions } from './catalog.js';
import { phoneSize } from './phone/body.js';

// Shooting targets in centimetres, evaluated without a DOM or a GPU.
// Each macro is defined on the visible side of the product in its shot pose.
const target = (label, focus, yaw, el, span) => ({ label, focus, yaw, el, span });
const bounds = (w,h,d,back = d/2) => ({ min:[-w/2,0,-back],max:[w/2,h,d/2] });

function packaging(w,h,d,jar) {
  const body = jar ? bounds(w*1.002,h,d*1.002) : bounds(w*1.04,h,d*1.04);
  const action = jar ? 'lift' : 'turn';
  return {
    anchors: {
      full: { label:'전체' },
      surface: jar ? target('상단 각인',[0,h,0],0,66,w*.94)
        : target('캔 윗면',[0,h-.06,-d*.05],-16,56,w*.93),
      detail: jar ? target('하단 각인',[0,h*.16,d*.49],14,4,w*.85)
        : target('유자 무늬',[0,h*.34,d*.49],14,6,w*.93),
      feature: jar ? target('크림 질감',[0,h*.65,d*.10],-25,24,w*.66)
        : target('금속 링',[0,h*.96,d*.42],12,17,w*.92),
      brand: target('라벨',[0,jar ? h*.33 : h*.74,d*.49],0,4,w*1.12),
    },
    actions: jar ? {lift:true,inspect:true} : {turn:true}, action, bounds:body,
    active: jar ? bounds(w*1.002,h*1.64,d*1.002) : body,
    open: body, heroAngle: jar ? 12 : 5, color: jar ? [.33,.23,.38] : [.39,.19,.09],
  };
}

function laptop(w,h,d) {
  const body = bounds(w,h,d);
  const open = bounds(w,h*.80+d*.99,d,d*.80);
  return {
    anchors: {
      full:{ label:'전체' },
      surface:target('상판 로고',[0,h,0],153,42,w*.49),
      detail:target('포트',[-w*.499,h*.47,-d*.26],-74,9,w*.32),
      feature:target('키캡',[w*.29,h*.75,-d*.29],32,34,w*.30),
      brand:target('화면',[0,h*.8+d*.47,-d*.62],-9,14,w*1.04),
    },
    actions: { open:true, explode:true }, action:'open', bounds:body,
    open, active:open, exploded:bounds(w,h+d*.38,d), heroAngle:10, color:[.13,.23,.42],
  };
}

function handset(w,h,d,options) {
  const {back,x,y,unit}=phoneSize(options);
  const body=bounds(w+.12,h,d+.11,back);
  const sweep=Math.hypot(w+.12,2*back);
  return {
    anchors:{
      full:{label:'전체'},
      surface:target('카메라 렌즈',[x,y,-back],-171,12,unit*4.36),
      detail:target('금속 프레임',[w/2,h*.65,0],76,11,w*.46),
      feature:target('켜진 화면',[0,h*.72,d/2],-12,6,w*1.07),
      brand:target('화면 로고',[0,h*.79,d/2],0,2,w),
    },
    actions:{flip:true},action:'flip',bounds:body,open:body,
    active:bounds(sweep,h,sweep),heroAngle:4,color:[.075,.18,.37],
  };
}

function fragrance(w,h,d) {
  const body=bounds(w+.05,h,d+.05);
  return {
    anchors:{
      full:{label:'전체'},
      surface:target('유리와 금속 캡',[0,h*.727,d*.12],-28,10,w*.86),
      detail:target('유리 굽',[w*.19,h*.093,d*.42],32,6,w*.69),
      feature:target('유리 어깨',[0,h*.655,d*.21],-21,15,w*.78),
      brand:target('향수 라벨',[0,h*.36,d/2],0,5,w*.99),
    },
    actions:{lift:true},action:'lift',bounds:body,open:body,
    active:bounds(w+.05,h*1.306,d+.05),heroAngle:7,color:[.38,.18,.135],
  };
}

function lipTint(w,h,d) {
  const body=bounds(w*1.04,h,d*1.04);
  return {
    tint:true,
    anchors:{
      full:{label:'전체'},
      surface:target('투명 용기',[0,h*.43,d*.45],-18,9,w*1.06),
      detail:target('실버 캡',[0,h*.87,d*.43],4,7,w*1.16),
      parts:target('컬러와 굴곡',[w*.11,h*.30,d*.4],-15,4,w*.88),
      feature:target('팁 질감',[0,h*.993,0],9,4,w*.64),
      brand:target('캡 각인',[0,h*.87,d*.43],0,5,w*1.27),
    },
    actions:{lift:true,inspect:true},action:'lift',label:'어플리케이터 열기',
    bounds:body,open:body,active:bounds(w*1.45,h*1.811,d*1.45),
    heroAngle:7,heroYaw:-12,orbits:{action:[-26,14,8,8],orbit:[49,-26,11,4]},
    color:[.75,.49,.63],
  };
}

const definitions = {
  phone:handset,
  perfume:fragrance,
  can:(w,h,d) => packaging(w,h,d,false),
  cosmetic:(w,h,d,options) => options.container==='tint'?lipTint(w,h,d):packaging(w,h,d,true),
  macbook:laptop,
};

export function describeProduct({ id, options }) {
  if (id==='car') return carShots(options);
  if (id==='sneaker') return sneakerShots(options);
  if (['smartwatch','earbuds','watch'].includes(id)) return wearableShots(id,{...productOptions(id),...options});
  if (!Object.hasOwn(definitions,id)) throw new RangeError('촬영 정보가 없는 상품 · ' + id);
  return definitions[id](options.widthMm/10, options.heightMm/10, options.depthMm/10, options);
}
