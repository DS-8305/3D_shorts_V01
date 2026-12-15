import { composeStems } from '../audio/mix.js';

// One four-channel source carries two stereo stems. Volume and mute use gain
// nodes, so the playhead never moves when a fader changes.
export function createWebAudio(workerCode,status) {
  let context,source,buffer,gains,master,settings,job,key;
  let ready=Promise.resolve();
  function stop() {
    if (!source) return;
    source.stop();
    source.disconnect();
    source=null;
  }
  function cancel() {
    if (job) {
      job.worker.terminate();
      job.resolve(null);
      job=null;
    }
  }
  function synth(film,track) {
    if (!workerCode || typeof Worker==='undefined') return Promise.resolve(composeStems(film,track));
    const url=URL.createObjectURL(new Blob([workerCode],{type:'text/javascript'}));
    try {
      const worker=new Worker(url);
      return new Promise(resolve=>{
        job={worker,resolve};
        const finish=value=>{
          if (worker!==job?.worker) return;
          worker.terminate();
          job=null;
          resolve(value);
        };
        worker.onmessage=e=>finish(e.data);
        worker.onerror=e=>{
          e.preventDefault();
          finish(composeStems(film,track));
        };
        worker.postMessage({film,track});
      });
    } catch {
      return Promise.resolve(composeStems(film,track));
    } finally { URL.revokeObjectURL(url); }
  }
  function volume(audio) {
    settings={...audio};
    if (!context) return;
    const set=(node,value)=>{
      const now=context.currentTime;
      if (source) node.gain.setTargetAtTime(value,now,.006);
      else node.gain.cancelScheduledValues(now).setValueAtTime(value,now);
    };
    set(gains[0],audio.musicGain);
    set(gains[1],audio.fxGain);
    set(master,audio.muted ? 0 : 1);
  }
  function load(film,audio) {
    volume(audio);
    const signature=JSON.stringify([film.profile.fps,film.profile.frameCount,film.seed,film.events,audio.track]);
    if (signature===key) {
      status(job ? '음향 준비 중' : '');
      return;
    }
    stop();
    cancel();
    key=signature;
    buffer=null;
    status('음향 준비 중');
    ready=synth(film,audio.track).then(stems=>{
      if (stems && key===signature) status('');
      return stems;
    });
  }
  let splitter;
  function connect() {
    context=new AudioContext({latencyHint:'interactive'});
    master=context.createGain();
    master.connect(context.destination);
    splitter=context.createChannelSplitter(4);
    gains=[0,1].map(i=>{
      const gain=context.createGain(),stereo=context.createChannelMerger(2);
      splitter.connect(stereo,i*2,0);
      splitter.connect(stereo,i*2+1,1);
      stereo.connect(gain).connect(master);
      return gain;
    });
    gains[0].gain.value=settings.musicGain;
    gains[1].gain.value=settings.fxGain;
    master.gain.value=settings.muted ? 0 : 1;
  }
  async function prepare() {
    if (!context) connect();
    const current=ready;
    const [stems]=await Promise.all([current,context.resume()]);
    if (current!==ready || !stems || buffer) return;
    const {music,effects,rate}=stems;
    buffer=context.createBuffer(4,music.length/2,rate);
    for (let c=0;c<4;c++) {
      const samples=buffer.getChannelData(c);
      const stem=c<2 ? music : effects;
      for (let i=0;i<samples.length;i++) samples[i]=stem[2*i+c%2];
    }
  }
  function start(offset,loop,when) {
    stop();
    source=context.createBufferSource();
    source.buffer=buffer;
    source.loop=loop;
    source.connect(splitter);
    source.start(when,offset);
  }
  function dispose() {
    stop(); cancel();
    key=null;
    buffer=null;
    ready=Promise.resolve();
    if (context) context.close();
    context=null;
  }
  return {load,volume,prepare,start,stop,dispose,now:()=>context.currentTime};
}
