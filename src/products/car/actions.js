import {smooth} from '../shared/surface.js';

export function sampleCar(p,phase,drive) {
  return {travel:drive==='roll'?-p.run*(1-smooth(.04,.88,phase)):0,
    lamps:smooth(.12,.33,phase),sweep:smooth(.02,.98,phase)};
}
