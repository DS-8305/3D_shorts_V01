import { createStudio } from '../engine/studio.js';

const el = id => document.getElementById(id);
const canvas = el('live');
const seek = el('seek');
const run = el('run');
let studio, frame = 0, task, started, timer;
let showFromStart = true;

function pause() {
  cancelAnimationFrame(task);
  task = null;
  run.setAttribute('aria-label', '재생');
  el('runIcon').setAttribute('d', 'M6 4 20 12 6 20Z');
}

function display(frameIndex) {
  if (!studio) return;
  frame = frameIndex;
  const { fps, duration } = studio.profile;
  studio.drawFrame(frame);
  seek.value = frame;
  seek.style.setProperty('--position', 100 * frame / Number(seek.max) + '%');
  el('clock').textContent = (frame / fps).toFixed(2) + ' / ' + duration.toFixed(2) + ' s';
}

function tick(ms) {
  const { fps, frameCount } = studio.profile;
  const current = Math.floor(Math.max(0, ms - started) * fps / 1000) % frameCount;
  if (current !== frame) display(current);
  task = requestAnimationFrame(tick);
}

export function toggle() {
  if (!studio || studio.context.quality !== 'preview') return;
  if (task != null) return pause();
  if (showFromStart) display(0);
  showFromStart = false;
  started = performance.now() - frame * 1000 / studio.profile.fps;
  run.setAttribute('aria-label', '일시 정지');
  el('runIcon').setAttribute('d', 'M6 4h4v16H6ZM14 4h4v16h-4Z');
  task = requestAnimationFrame(tick);
}

export function jump(index) {
  pause();
  showFromStart = false;
  display(index);
}

export function close() {
  clearTimeout(timer);
  pause();
  studio?.dispose();
  studio = null;
  el('renderError').hidden = true;
}

function resize() {
  if (!studio || studio.context.quality !== 'preview' || canvas.hidden) return;
  const dpr = Math.min(2, window.devicePixelRatio);
  studio.resize(canvas.clientWidth * dpr, canvas.clientHeight * dpr);
  display(frame);
}

export function render(project, seconds) {
  clearTimeout(timer);
  const comparison = seconds !== undefined;
  try {
    if (!comparison || studio?.context.quality !== 'output') {
      close();
      studio = createStudio(canvas, project, comparison ? 'output' : 'preview');
    }
    if (comparison) {
      studio.drawAt(seconds);
    } else {
      seek.max = studio.profile.frameCount - 1;
      frame = studio.heroFrame;
      showFromStart = true;
      resize();
      if (studio.issues.length) return studio.issues;
    }
  } catch (error) {
    close();
    console.error(error);
    el('renderError').hidden = false;
    el('renderError').textContent = '3D 화면을 열 수 없습니다. WebGL 2와 브라우저 그래픽 가속을 확인하세요.';
  }
  return [];
}

export function schedule(project, onIssues) {
  clearTimeout(timer);
  pause();
  timer = setTimeout(() => onIssues(render(project)), 220);
}

run.onclick = toggle;
canvas.onclick = toggle;
el('reset').onclick = () => jump(0);
seek.oninput = () => jump(seek.valueAsNumber);
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
new ResizeObserver(resize).observe(canvas);
window.addEventListener('pagehide', () => { pause(); });
