import { createStudio } from '../engine/studio.js';
import { compileFilm } from '../direction/compile.js';
import { createWebAudio } from '../player/web-audio.js';
import { createTransport,silentClock } from '../player/transport.js';
import { monitorPreview,previewSize } from './preview.js';
import { stepFrame,thumbnails } from './timeline.js';
import { placeGuides } from './guides.js';

const el=id=>document.getElementById(id);
const canvas=el('live'),seek=el('seek'),run=el('run');
const monitor=monitorPreview(el('speed'),el('quality'),resize);
const status=label=>{el('audioStatus').textContent=label;};
let studio,player,audio,task,timer,frame=0,frameListener,showFromStart=true;
let loop=true,safe=false;

export function initAudio(code) { audio=createWebAudio(code,status); }
export function onFrame(callback) { frameListener=callback; }

function running(on) {
  run.dataset.playing=String(Boolean(on && player?.active));
  run.setAttribute('aria-label',on ? '일시 정지' : '재생');
  el('runIcon').setAttribute('d',on ? 'M6 4h4v16H6ZM14 4h4v16h-4Z' : 'M6 4 20 12 6 20Z');
}
export function pause() {
  cancelAnimationFrame(task);
  player?.pause();
  running(false);
  monitor.reset();
}
function display(index) {
  if (!player) return;
  frame=index;
  const {fps,duration}=studio.profile;
  const pose=studio.drawFrame(frame);
  if (studio.film) frameListener?.(studio.film,pose);
  seek.value=frame;
  seek.style.setProperty('--position',100*frame/Number(seek.max)+'%');
  el('clock').textContent='#'+frame+' · '+(frame/fps).toFixed(2)+' / '+duration.toFixed(2)+' s';
}
function tick(displayMs) {
  const next=player.read(displayMs),changed=frame!==next;
  if (changed) display(next);
  if (!player.playing) return pause();
  monitor.tick(changed,studio.profile.fps);
  task=requestAnimationFrame(tick);
}
async function play(index) {
  pause();
  if (index!==frame) display(index);
  showFromStart=false;
  const current=player;
  running(true);
  try { await current.play(frame); }
  catch {
    if (player!==current) return;
    status('소리 사용 불가 · 무음 재생');
    player=createTransport(studio.profile,silentClock);
    player.loop=loop;
    return play(frame);
  }
  if (current!==player || !player.active) return;
  running(true);
  monitor.reset();
  task=requestAnimationFrame(tick);
}
export function toggle() {
  if (!player || timer) return;
  if (player.playing) return pause();
  play(showFromStart || (!loop && frame===Number(seek.max)) ? 0 : frame);
}
export function jump(index) {
  pause();
  showFromStart=false;
  display(index);
}
export function step(delta) {
  if (player) jump(stepFrame(frame,delta,studio.profile));
}
export function updateAudio(settings,trackChanged) {
  if (!studio?.film) return;
  if (!trackChanged) return audio.volume(settings);
  const resume=player.playing;
  pause();
  audio.load(studio.film,settings);
  if (resume) play(frame);
}

export function cancel() {
  clearTimeout(timer);
  timer=null;
  pause();
}
export function close() {
  cancel();
  studio?.dispose();
  player=null;
  studio=null;
  el('guides').hidden=true;
  el('openBoard').disabled=true;
  el('renderError').hidden=true;
  run.disabled=true;
}
function resize() {
  if (!player || canvas.hidden) return;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  const size=previewSize(w,h,monitor.mode(),window.devicePixelRatio);
  studio.resize(size.width,size.height);
  placeGuides(el('guides'),studio.profile,w,h);
  el('guides').hidden=!safe || !studio.film;
  display(frame);
}
export function render(project,seconds,at) {
  const comparison=seconds!==undefined;
  try {
    if (!comparison || studio?.context.quality!=='output') {
      close();
      studio=createStudio(canvas,project,comparison ? 'output' : 'preview');
    }
    if (comparison) {
      studio.drawAt(seconds);
      return [];
    }
    const {film,profile}=studio;
    if (film) audio.load(film,project.audio);
    else status('V2 · 무음');
    player=createTransport(profile,film ? audio : silentClock);
    player.loop=loop;
    seek.max=profile.frameCount-1;
    frame=at===undefined ? studio.heroFrame : stepFrame(at,0,profile);
    el('openBoard').disabled=!film;
    run.disabled=false;
    showFromStart=at===undefined;
    resize();
    if (film) {
      thumbnails(studio,canvas,el('cuts').children);
      resize();
    }
    return studio.issues;
  } catch (error) {
    close();
    console.error(error);
    el('renderError').hidden=false;
    el('renderError').textContent='3D 화면을 열 수 없습니다. WebGL 2와 브라우저 그래픽 가속을 확인하세요.';
    return [];
  }
}

// Transient pointer poses have no history entry and share the current GPU resources.
export function previewCamera(project) {
  if (studio?.film) studio.drawFrame(frame,project ? compileFilm(project) : studio.film);
}
export function withPreview(draw) {
  if (!studio?.film || timer) return;
  pause();
  try { draw(studio,canvas); }
  finally { resize(); }
}
export function schedule(readValid,onIssues) {
  cancel();
  el('openBoard').disabled=true;
  timer=setTimeout(()=>onIssues(render(readValid())),200);
}

run.onclick=toggle;
canvas.onclick=()=>{ if (!el('keyEditor').open || !studio?.film) toggle(); };
el('reset').onclick=()=>jump(0);
el('back').onclick=()=>step(-1);
el('forward').onclick=()=>step(1);
el('loop').onclick=()=>{
  loop=!loop;
  el('loop').setAttribute('aria-pressed',String(loop));
  if (!player) return;
  player.loop=loop;
  if (player.playing) play(frame);
};
el('safe').onclick=()=>{
  safe=!safe;
  el('safe').setAttribute('aria-pressed',String(safe));
  el('guides').hidden=!safe || !studio?.film;
};
seek.oninput=()=>player?.playing ? play(seek.valueAsNumber) : jump(seek.valueAsNumber);
document.addEventListener('visibilitychange',()=>{if (document.hidden) pause();});
new ResizeObserver(resize).observe(canvas);
window.addEventListener('pagehide',event=>{
  pause();
  if (!event.persisted) audio.dispose();
});
