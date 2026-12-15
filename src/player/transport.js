// Drive picture and sound from one clock. A new operation invalidates any
// pending resume, including one still waiting for the audio worker.
export function createTransport(profile,source) {
  const { fps, frameCount }=profile;
  let frame=0, epoch=0, playing=false, started=0, origin=0, active=false;
  let displayOrigin,previous;
  const stop=()=>{
    if (active) source.stop();
    active=false;
  };
  function pause() {
    epoch++;
    playing=false;
    stop();
  }
  async function play(index=frame) {
    pause();
    const ticket=epoch;
    frame=Math.max(0,Math.min(frameCount-1,index));
    playing=true;
    try {
      await source.prepare();
      if (epoch!==ticket) return;
      origin=frame;
      displayOrigin=undefined;
      previous=0;
      started=source.now();
      source.start(origin/fps,state.loop,started);
      active=true;
    } catch (error) {
      if (ticket!==epoch) return;
      pause();
      throw error;
    }
  }
  function read(displayMs) {
    if (playing && active) {
      const elapsed=Math.max(0,source.now()-started)*fps;
      let advance=Math.floor(elapsed+1e-7);
      if (Number.isFinite(displayMs)) {
        // AudioContext advances in blocks. Keep an even display cadence
        // while it agrees with the audio clock to within a single frame.
        const expected=Math.round((displayMs-displayOrigin)*fps/1000);
        if (Math.abs(expected-elapsed)<=1) advance=expected;
        else {
          advance=Math.round(elapsed);
          displayOrigin=displayMs-advance*1000/fps;
        }
      }
      previous=Math.max(previous,advance);
      const raw=origin+previous;
      if (!state.loop && origin+elapsed+1e-7>=frameCount) {
        frame=frameCount-1;
        pause();
      } else frame=state.loop ? raw%frameCount : Math.min(raw,frameCount-1);
    }
    return frame;
  }
  function seek(index) {
    frame=Math.max(0,Math.min(frameCount-1,index));
    if (playing) return play(frame);
  }
  const state={play,pause,read,seek,loop:true,get playing(){return playing;},get active(){return active;}};
  return state;
}

export const silentClock={
  now:()=>performance.now()/1000, prepare(){},start(){},stop(){},
};
