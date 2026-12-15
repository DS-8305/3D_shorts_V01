import {strapPath} from '../products/shared/strap.js';
import {caseSize,budPose} from '../products/earbuds/hinge.js';
import {budEvents} from '../products/earbuds/actions.js';

const presets={
  smartwatch:{intro:'크라운과 유리',action:'illuminate',label:'점등',color:[.051,.205,.221],
    sounds:[['crown',.22],['pulseLight',.51]]},
  earbuds:{intro:'충전 케이스',action:'reveal',label:'순차 공개',color:[.186,.159,.341]},
  watch:{intro:'베젤과 눈금',action:'wind',label:'태엽 감기',color:[.082,.19,.156],
    sounds:[['wind',.25],['escapement',.48]]},
};

export function wearableDefaults(id) {
  if (!Object.hasOwn(presets,id)) throw new RangeError('웨어러블 상품을 선택하세요.');
  return structuredClone(presets[id]);
}

const aim=(label,focus,yaw,el,span)=>({label,focus,yaw,el,span});

export function wearableShots(id,o) {
  const preset=wearableDefaults(id);
  const base={...preset,actions:{[preset.action]:true},sustained:true};
  const full={label:'전체'};
  if (id==='earbuds') {
    const s=caseSize(o),{w,h,d}=s;
    const body={min:[-w/2,0,-d/2-.105],max:[w/2,h,d/2+.05]};
    const active={min:[-w*.521,0,-d*.96-h*.37],max:[w*.521,Math.max(2.05*h,s.seam+Math.hypot(d,h-s.seam)),d*.52]};
    const show=o.caseMode==='show',left=budPose(s,-1,1);
    const label=aim('케이스 로고',[0,.34*h,.5*d],0,7,.71*w);
    return {...base,bounds:body,open:show?active:body,active,heroAngle:show?12:15,
      caseSize:s,caseMode:o.caseMode,sounds:budEvents[o.caseMode],
      anchors:{full,surface:aim(preset.intro,[0,h*.53,d*.44],-16,19,w*.96),
        detail:aim('충전 표시등',[0,.505*h,d/2],16,8,w*.46),
        parts:aim('경첩',[0,s.seam,-d/2],163,22,w*.85),
        feature:show?aim('왼쪽 유닛',[left.x,left.y,left.z+.16*d],-21,8,w*.59):label,brand:label}};
  }
  const p=strapPath(o),{w,h,d,center:y,z,radius:r,thickness}=p;
  const smart=id==='smartwatch',faceZ=z+d/2+(smart?.14:.34);
  const body={min:[-w/2-.03,0,-r-thickness*.58],max:[w/2+.335,y*2+.075,faceZ+.04]};
  const crown=aim('크라운',[w/2+.22,y+(smart?h*.193:0),z],63,11,.51*w);
  const face=aim('문자판',[0,y,faceZ],-7,6,smart?w*.99:w*.91);
  return {...base,bounds:body,active:body,open:body,heroAngle:6,movement:o.movement,
    anchors:{full,surface:smart?aim(preset.intro,[w*.36,y+h*.17,z+.33*d],48,13,w*.78)
      :aim(preset.intro,[w*.045,y+.117*h,faceZ],-18,19,w*.79),
      detail:smart?face:crown,feature:face,
      parts:aim('밴드 연결부',[0,y+p.lug,r],-29,39,w*.81),
      brand:aim('브랜드',[0,y+.17*h,faceZ],1,5,.8*w)}};
}
