import { preparePhoto } from '../brand/photo-image.js';
import { createStudio } from '../engine/studio.js';
import { createTransport,silentClock } from './transport.js';
import { createWebAudio } from './web-audio.js';
import { createFrameReader } from './capture.js';

const el=id=>document.getElementById(id);
const {project,worker}=JSON.parse(el('data').textContent);
const canvas=el('screen'),controls=el('controls'),seek=el('seek'),button=el('play');
const status=message=>el('status').textContent=message;
document.title=el('title').textContent=project.brand.productName;
const capture=new URLSearchParams(location.search).get('capture')==='1';

function mount(studio) {
  const {profile,film}=studio;
  const turn=project.story?.relief?.solid && film?.cuts.find(c=>c.id==='action');
  const audio=film ? createWebAudio(worker,status) : silentClock;
  let player=createTransport(profile,audio);
  let frame=studio.heroFrame,initial=true,raf,hide,revision=0;
  seek.max=profile.frameCount-1;
  if (film) audio.load(film,project.audio);
  el('mute').hidden=!film;
  function draw(index) {
    frame=index;
    const pose=studio.drawFrame(frame);
    if(turn){
      el('turnAngle').value=pose.name==='action'?Math.round(pose.phase*360):0;
      el('turnValue').value=Math.round(pose.yaw)+'°';
    }
    seek.value=frame;
    el('time').textContent=(frame/profile.fps).toFixed(2)+' / '+profile.duration.toFixed(2)+' s';
  }
  function wake() {
    clearTimeout(hide);
    controls.classList.remove('idle');
    if (player.active) hide=setTimeout(()=>controls.classList.add('idle'),1800);
  }
  function pause() {
    revision++;
    cancelAnimationFrame(raf);
    player.pause();
    button.setAttribute('aria-label','재생');
    button.dataset.playing='false';
    el('icon').setAttribute('d','M6 4 20 12 6 20Z');
    wake();
  }
  function tick(ms) {
    const next=player.read(ms);
    if (frame!==next) draw(next);
    if (player.playing) raf=requestAnimationFrame(tick);
  }
  async function play(index) {
    pause();
    const token=revision;
    initial=false;
    draw(index);
    button.setAttribute('aria-label','일시 정지');
    el('icon').setAttribute('d','M6 4h4v16H6ZM14 4h4v16h-4Z');
    try { await player.play(index); }
    catch {
      if (token!==revision) return;
      status('소리를 사용할 수 없어 무음으로 재생합니다.');
      el('mute').hidden=true;
      player=createTransport(profile,silentClock);
      return play(index);
    }
    if (token!==revision || !player.active) return;
    button.dataset.playing='true';
    raf=requestAnimationFrame(tick);
    wake();
  }
  const toggle=()=>player.playing ? pause() : play(initial ? 0 : frame);
  function changeMute(toggle=false) {
    if (!film) return;
    if (toggle) {
      project.audio.muted=!project.audio.muted;
      audio.volume(project.audio);
    }
    const muted=project.audio.muted;
    el('mute').setAttribute('aria-label',muted ? '소리 켜기':'음소거');
    el('sound').setAttribute('d',muted ? 'M17 10l5 5m0-5-5 5':'M17 9q3 3 0 6M20 6q5 6 0 12');
    wake();
  }
  changeMute();
  button.onclick=canvas.onclick=toggle;
  if(turn){
    el('turn').hidden=false;
    canvas.classList.add('spin');
    canvas.setAttribute('aria-label','3D 상품 영상 · 좌우로 드래그하여 AI가 추정한 면 확인');
    const angle=el('turnAngle');
    function inspect(degrees){
      pause();
      initial=false;
      draw(turn.startFrame+Math.round(degrees*(turn.endFrame-turn.startFrame-1)/360));
    }
    angle.oninput=()=>inspect(angle.valueAsNumber);
    let start,dragged=false;
    canvas.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0) return;
      dragged=false;
      start={x:e.clientX,angle:angle.valueAsNumber};
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove=e=>{
      if(!start||!canvas.hasPointerCapture(e.pointerId)) return;
      const distance=e.clientX-start.x;
      if(!dragged&&Math.abs(distance)<4) return;
      dragged=true;
      const width=Math.min(canvas.clientWidth,canvas.clientHeight*profile.width/profile.height);
      const degrees=start.angle+360*distance/Math.max(1,width);
      inspect((degrees%360+360)%360);
    };
    canvas.onlostpointercapture=()=>{start=null;};
    canvas.onclick=()=>{if(!dragged) toggle();dragged=false;};
  }
  el('mute').onclick=()=>changeMute(true);
  seek.oninput=()=>{
    initial=false;
    if (player.playing) play(seek.valueAsNumber);
    else draw(seek.valueAsNumber);
  };
  el('full').hidden=!document.fullscreenEnabled;
  el('full').onclick=()=>document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  document.addEventListener('pointermove',wake);
  document.addEventListener('keydown',e=>{
    if (e.ctrlKey || e.metaKey || e.altKey || e.target===el('turnAngle')) return;
    wake();
    if (e.code==='Space') { e.preventDefault(); toggle(); }
    if (e.code==='KeyM') changeMute(true);
    if (['ArrowLeft','ArrowRight'].includes(e.key)) {
      e.preventDefault();
      pause();
      initial=false;
      draw(Math.min(profile.frameCount-1,Math.max(0,frame+(e.key==='ArrowLeft' ? -1 : 1))));
    }
  });
  document.addEventListener('visibilitychange',()=>{if (document.hidden) pause();});
  window.addEventListener('pagehide',e=>{
    pause();
    if (!e.persisted) { audio.dispose?.(); studio.dispose(); }
  });
  function resize() {
    const dpr=Math.min(2,window.devicePixelRatio);
    studio.resize(Math.max(1,canvas.clientWidth*dpr),Math.max(1,canvas.clientHeight*dpr));
    draw(frame);
  }
  new ResizeObserver(resize).observe(canvas);
  resize();
}

async function start() {
  if (project.story||project.photo) await preparePhoto(project.story??project.photo);
  const studio=createStudio(canvas,project,capture ? 'output' : 'preview');
  if (capture) {
    controls.hidden=true;
    window.captureFrame=createFrameReader(studio,canvas);
  } else mount(studio);
}
window.studioReady=start().catch(error=>{
  controls.hidden=false;
  status('3D 재생을 시작할 수 없습니다. WebGL 2와 그래픽 가속을 확인하세요.');
  if (project.photo||project.story) status(error.message);
  console.error(error);
});
