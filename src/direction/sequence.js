import { resolveAnchor } from './anchors.js';
import { resolveLook } from './looks.js';

const shots = [
  // id, shortest duration, weight, target, movement, action, caption
  ['intro',5,1.18,'surface','macro','still','도입'],
  ['detail',15,1,'detail','macro','still','접사'],
  ['parts',20,1.45,'full','orbit','explode','분리'],
  ['action',5,2.16,'full','orbit','primary','작동'],
  ['feature',20,1.04,'feature','macro','still','특징'],
  ['brand',30,1.18,'brand','zoom','still','브랜드'],
  ['orbit',10,1.52,'full','orbit','orbit','회전'],
  ['hero',5,1.65,'full','zoom','still','마무리'],
];

export function planCuts(product, profile, style) {
  const { speed } = resolveLook(style);
  const { duration, fps, frameCount } = profile;
  const cuts = shots.filter(([,min]) => min <= duration).map(([id,,weight,anchor,move,action,label]) => {
    if (id==='parts' && product.anchors.parts) {
      anchor='parts'; move='macro'; action='still'; label=product.anchors.parts.label;
    }
    if (action==='primary') action = product.action;
    if (id==='feature' && product.actions.inspect) action='inspect';
    if(product.tint && product.anchors[anchor] && anchor!=='full') label=product.anchors[anchor].label;
    const choice = resolveAnchor(product,{anchor,action});
    if (choice.action === 'orbit' && choice.reason) label='둘러보기';
    if (id==='action') label = product.label || ({turn:'회전',lift:'열기',open:'펼치기',flip:'뒤집기'})[choice.action] || label;
    if (id==='orbit' && product.action==='turn') label='전경';
    const detail = choice.anchor!=='full';
    const tempo = detail ? 1/speed : id==='action' ? speed : 1;
    if (duration>=20 && id==='action') weight=1.46;
    if (duration>=20 && id==='feature') weight=1.5;
    if (id==='action' && action==='turn' && duration>=15) label='한 바퀴';
    return { id, label, ...choice, move:detail ? move : move==='macro' ? 'orbit' : move, detail, weight:weight*tempo };
  });
  // Reserve reading time before rounding cumulative weighted boundaries.
  const reserve = Math.ceil(fps*1.22);
  const total = cuts.reduce((sum,c) => sum+c.weight,0);
  let cursor = 0, weight = 0;
  return cuts.map(({weight:w,...cut},i) => {
    weight += w;
    const startFrame = cursor;
    cursor = i===cuts.length-1 ? frameCount : Math.round((frameCount-reserve)*weight/total);
    return { ...cut, startFrame, endFrame:cursor };
  });
}
