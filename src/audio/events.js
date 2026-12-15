import { seedFor } from '../project/seed.js';
import { createSynth,tau } from './synth.js';

export function soundEvents(film,rate=48000) {
  const events=[...film.events];
  for (const c of film.cuts) {
    const mark=(type,u)=>events.push({type,cutId:c.id,frame:c.startFrame+Math.floor(u*(c.endFrame-c.startFrame))});
    if (c.action==='open') {
      mark('hinge',.09);
      mark('boot',.55);
      mark('key',.8);
    }
    if (c.action==='flip') mark('wake',.68);
    if (c.action==='lift' && !c.hold) mark('lower',.965);
    if (c.action==='explode') mark('return',.96);
  }
  return events.map(e=>({...e,sample:Math.round(e.frame*rate/film.profile.fps)}))
    .sort((a,b)=>a.sample-b.sample);
}

export function composeEffects(film,rate=48000) {
  const s=createSynth(film.profile,rate,seedFor(film.seed,'effects'));
  const atKey=seedFor(film.seed,'key')%4;
  const shift=[0,2,-2,3][atKey];
  function click(start,pan,base,level) {
    s.add(start,.18,pan,t=>level*(.53*Math.sin(tau*base*t)*Math.exp(-33*t)
      +.27*Math.sin(tau*base*2.62*t)*Math.exp(-65*t)+.63*s.noise()*Math.exp(-188*t)));
  }
  function sweep(start,length,strength,pan) {
    let low=0,slow=0;
    s.add(start,length,pan,(t,u)=>{
      const env=Math.sin(u*Math.PI)**2;
      low+=(s.noise()-low)*(.045+.117*env);
      slow+=(low-slow)*.017;
      return strength*env*(low-slow+.14*Math.sin(tau*t*(90+76*u)));
    });
  }
  for (const {type,sample,frame} of soundEvents(film,rate)) {
    const pan=frame%2 ? -.34 : .34;
    switch(type) {
      case 'cut': if (frame!==0) sweep(sample,.29,.097,pan); break;
      case 'wake': s.pluck(sample,76+shift,.14,.15,.45); break;
      case 'flip': case 'turn': case 'explode': sweep(sample,.57,.21,-pan); break;
      case 'lift': case 'open': case 'hinge':
        click(sample,-.15,466,.159);
        sweep(sample,.32,.138,.18);
        break;
      case 'lower': case 'return':
        click(sample,0,247,.31);
        click(sample+rate*.027,.14,556,.115);
        break;
      case 'key': click(sample,.21,694,.13); break;
      case 'inspect': sweep(sample,.36,.12,pan); break;
      case 'boot': case 'title':
        (type==='boot' ? [62,69,73] : [50,57,66,76]).forEach((note,i)=>{
          s.pluck(sample+i*.042*rate,note+shift,.141-i*.018,(i-1)*.27,.38);
        });
        break;
    }
  }
  return s.finish(.31,.08);
}
