import { seedFor } from '../project/seed.js';
import { createSynth,hz,tau } from './synth.js';

export const tracks={pulse:'리드미컬',ambient:'잔잔한 곡',none:'배경음 없음'};
const chords=[[50,57,61,64,66],[47,54,57,62,66],[43,50,57,59,62],[45,52,57,59,64]];

export function composeScore(film,audio,rate=48000) {
  const {profile,seed}=film;
  const s=createSynth(profile,rate,seedFor(seed,'music'));
  if (audio.track==='none' || audio.muted) return s.data;
  const rhythm=audio.track==='pulse';
  const seconds=profile.frameCount/profile.fps;
  const bars=Math.max(2,Math.round(seconds/(rhythm ? 2 : 3.3)));
  const bar=seconds/bars;
  const shift=[0,2,-2,3][seedFor(seed,'key')%4];
  for (let m=0;m<bars;m++) {
    const notes=chords[m===bars-1 ? 0 : m%4].map(n=>n+shift);
    const at=beat=>(m+beat/4)*bar*rate;
    // Slow pads, two subtly detuned oscillators per note.
    notes.forEach((n,i)=>{
      const freq=hz(n)*tau;
      s.add(at(0),bar*1.16,i===0 ? 0 : i%2 ? -.65 : .65,(t,u)=>{
        const env=Math.min(1,u*7,(1-u)*4.2);
        return env*(i===0 ? .094 : rhythm ? .028 : .052)*
          (Math.sin(t*freq)+.47*Math.sin(t*freq*1.002+.6*i));
      });
    });
    const phrase=rhythm ? [1,3,4,2,1,4] : [1,4,3,2];
    const beats=rhythm ? [0,.75,1.5,2,2.75,3.5] : [0,.96,2.3,3.05];
    phrase.forEach((idx,i)=>{
      if (m===bars-1 && beats[i]>2.5) return;
      const level=(rhythm ? .137 : .124)*(1+s.noise()*.12);
      const pitch=notes[idx]+(i%3===0 ? 0 : 12);
      s.pluck(at(beats[i]),pitch,level,.46*s.noise(),rhythm ? .21 : .58);
      s.pluck(at(beats[i]+.75),pitch,level*.21,-.54,.26);
    });
    if (!rhythm) continue;
    // Bass pulse, soft kick, brushed offbeats and a backbeat.
    for (let step=0;step<4;step++) {
      if (m===bars-1 && step===3) continue;
      s.add(at(step),.32,0,t=>.265*Math.exp(-12*t)*Math.sin(tau*(52*t+1.53*(1-Math.exp(-42*t)))));
      s.pluck(at(step+.25),notes[0]-12,.129,0,.135);
      let prev=0;
      s.add(at(step+.5),.102,step%2?.36:-.36,t=>{
        const n=s.noise(),hi=n-prev;
        prev=n;
        return hi*.036*Math.exp(-55*t);
      });
      if (step%2) {
        let low=0;
        s.add(at(step),.18,.08,t=>{
          low+=.35*(s.noise()-low);
          return .18*low*Math.exp(-24*t)+.075*Math.sin(191*t*tau)*Math.exp(-35*t);
        });
      }
    }
  }
  return s.finish(.67,.32);
}
