import {sampleCar} from '../products/car/actions.js';
import {sampleSneaker} from '../products/sneaker/actions.js';
import { sampleSmartwatch } from '../products/smartwatch/actions.js';
import { sampleEarbuds } from '../products/earbuds/actions.js';
import { samplePhone } from '../products/phone/actions.js';

const smooth = (a,b,t) => {
  const x = Math.min(1,Math.max(0,(t-a)/(b-a)));
  return x*x*x*(10+x*(6*x-15));
};

export function sampleAction(action, phase, product, {opened,hold,lower,fullTurn} = {}) {
  const has = name => Boolean(product.actions[name]);
  const unfolding = action==='open' && has('open');
  const progress = (a,b) => unfolding ? smooth(a,b,phase) : Number(Boolean(opened) && has('open'));
  const pulse = smooth(.04,.42,phase)-smooth(.60,.98,phase);
  const turn = action==='turn' && has('turn');
  let lift=0;
  if (action==='lift' && has('lift')) lift=hold ? smooth(.04,.8,phase) : pulse;
  if (action==='inspect' && has('inspect')) lift=1;
  if (lower && has('lift')) lift=1-smooth(.03,.7,phase);
  // A complete spin settles early so the label returns to camera.
  const angle = fullTurn ? -2*Math.PI*(1-smooth(0,.76,phase))
    : -1.86*(1-smooth(0,.87,phase))+.24*Math.sin(Math.PI*phase);
  let pose={};
  if (has('cruise')) pose=sampleCar(product.car,action==='cruise'?phase:Number(Boolean(opened)),product.drive);
  if (has('stride')) pose={shoes:sampleSneaker(product.shoeOptions,action==='stride'?phase:Number(Boolean(opened)))};
  if (has('illuminate')) pose=sampleSmartwatch(action==='illuminate'?smooth(.21,.77,phase):Number(Boolean(opened)));
  if (has('wind')) pose={crown:-Math.PI*1.65*(action==='wind'?smooth(.13,.84,phase):Number(Boolean(opened)))};
  if (has('reveal')) pose=sampleEarbuds(action==='reveal'?phase:Number(Boolean(opened)),product.caseMode);
  return {
    ...pose,
    angle: turn ? angle : 0,
    ...(has('flip') ? samplePhone(action==='flip'?smooth(.025,.8,phase):1,action==='flip'?smooth(.54,.83,phase):Number(Boolean(opened))) : {}),
    lift,
    separation: action==='explode' && has('explode') ? pulse : 0,
    lid:106*progress(0,.63), power:progress(.38,.55), boot:progress(.47,.76),
    desktop:progress(.66,.79), app:progress(.78,.93), expand:progress(.9,1),
  };
}
