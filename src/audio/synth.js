// All positions are integer sample offsets, with interleaved stereo output.
export const tau=2*Math.PI;
export const hz=midi=>440*2**((midi-69)/12);

export function createSynth(profile,rate,seed) {
  if (!Number.isInteger(rate) || rate<8000 || rate>192000) throw new RangeError('오디오 표본 주파수를 확인하세요.');
  const frames=Math.round(rate*profile.frameCount/profile.fps);
  const data=new Float32Array(2*frames);
  let state=seed>>>0;
  const noise=()=>{ state=(Math.imul(state,1664525)+1013904223)>>>0; return state/2147483648-1; };

  function add(start,seconds,pan,voice) {
    const first=Math.round(start);
    const end=Math.min(frames,first+Math.round(seconds*rate));
    const l=Math.cos((pan+1)*Math.PI/4),r=Math.sin((pan+1)*Math.PI/4);
    const release=1/(rate*.012);
    for (let i=Math.max(0,first);i<end;i++) {
      const t=(i-first)/rate;
      const value=voice(t,t/seconds)*Math.min(1,(end-i-1)*release);
      data[2*i]+=l*value;
      data[2*i+1]+=r*value;
    }
  }

  function pluck(start,note,level,pan=0,tail=.35) {
    const f=tau*hz(note);
    add(start,tail*4.5,pan,t=>{
      const u=f*t,env=Math.exp(-t/tail);
      const tine=.31*Math.sin(2.003*u)*env+.16*Math.sin(4.01*u)*env**3;
      return level*env*(1-Math.exp(-t*235))*(Math.sin(u)+tine);
    });
  }

  function finish(limit,fade) {
    const edge=Math.round(rate*fade);
    for (let i=0;i<frames;i++) {
      const env=Math.min(1,i/(rate*.008),(frames-1-i)/edge);
      for (let ch=0;ch<2;ch++) {
        const n=2*i+ch;
        data[n]=env===0 ? 0 : limit*Math.tanh(data[n]/limit)*env;
      }
    }
    return data;
  }
  return { data,add,pluck,noise,finish };
}
