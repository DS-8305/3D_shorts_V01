import standard from '../../fixtures/projects/mac-default.json';
import reference from '../../fixtures/projects/mac-reference.json';
import { decodeProject, encodeProject } from '../project/codec.js';
import { parseProject } from '../project/schema.js';
import { aspects, sizes, rates, durations, resolveProfile } from '../project/profile.js';
import { layoutBrand } from '../brand/layout.js';
import { paintBrand, canvasMetrics } from '../brand/paint.js';

const el = id => document.getElementById(id);
const { frames, player } = JSON.parse(el('data').textContent);
const captions = {
  satin: '알루미늄 표면', inlay: '상판 로고', ports: '포트 접사',
  unfold: '화면 열림', keys: '키보드 각인', desktop: '앱 실행', spill: '화면 반사광',
  orbit: '제품 회전 구도', hero: '제품명과 바닥 반사', close: '화면 닫힘',
};
const number = n => n.toLocaleString('ko-KR');
const pressed = (button, on) => button.setAttribute('aria-pressed', String(on));
const canvas = el('preview');
const ctx = canvas.getContext('2d');
let project = structuredClone(standard);
const drafts = { standard, v2: reference };
let current = frames.findIndex(f => f.name === 'hero');

function showTitle(on) {
  pressed(el('shotTab'), !on);
  pressed(el('titleTab'), on);
  canvas.hidden = !on;
  el('frame').hidden = on;
  el('viewerNote').textContent = on
    ? '선택한 화면비에 맞춰 문구 배치를 미리 봅니다. 좌우 키로 기준 장면을 열 수 있습니다.'
    : 'V2 원본에서 캡처한 11개 장면입니다. 설정을 바꿔도 원본은 그대로 유지됩니다.';
}

function showFrame(index) {
  showTitle(false);
  current = (index + frames.length) % frames.length;
  const f = frames[current];
  const caption = f.name === 'unfold' ? (f.frame === 607 ? '키보드 반사' : '부팅 화면') : captions[f.name];
  el('caption').textContent = caption;
  el('position').textContent = f.seconds.toFixed(2) + ' s   /   #' + f.frame;
  el('count').textContent = String(current + 1).padStart(2, '0') + ' / ' + frames.length;
  el('frame').src = f.image;
  el('frame').alt = caption;
  const strip = el('strip');
  for (const [i, button] of [...strip.children].entries()) pressed(button, i === current);
  const selected = strip.children[current];
  strip.scrollLeft = selected.offsetLeft - strip.offsetLeft - (strip.clientWidth - selected.offsetWidth) / 2;
}

frames.forEach((frame, index) => {
  const button = document.createElement('button');
  const image = new Image();
  image.alt = frame.name;
  image.src = frame.image;
  button.append(image, frame.seconds.toFixed(2));
  button.onclick = () => showFrame(index);
  el('strip').append(button);
});
el('shotTab').onclick = () => showTitle(false);
el('titleTab').onclick = () => showTitle(true);
el('prev').onclick = () => showFrame(current - 1);
el('next').onclick = () => showFrame(current + 1);
document.addEventListener('keydown', event => {
  if (event.target.matches('input,textarea,select') || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    showFrame(current + (event.key === 'ArrowLeft' ? -1 : 1));
  }
});
el('expand').hidden = !document.fullscreenEnabled;
el('expand').onclick = () => el('stage').requestFullscreen();
if (player) {
  el('play').hidden = false;
  const url = URL.createObjectURL(new Blob([player], { type: 'text/html' }));
  el('play').onclick = () => window.open(url, '_blank', 'noopener');
}

function displayIssues(issues) {
  el('errors').hidden = !issues.length;
  el('hint').hidden = Boolean(issues.length);
  el('errors').textContent = issues.map(i => i.path + ' · ' + i.reason + ' ' + i.hint).join('\n');
}

function update() {
  const { output, direction, brand } = project;
  const v2 = direction.duration === 'v2';
  pressed(el('standard'), !v2);
  pressed(el('v2'), v2);
  el('profile').disabled = v2;
  for (const button of el('ratios').children) pressed(button, button.value === output.aspect);
  el('size').value = output.size;
  el('fps').value = output.fps;
  el('duration').value = direction.duration;
  el('hex').textContent = brand.color.toUpperCase();
  const p = resolveProfile(output, direction.duration);
  el('spec').textContent = p.width + ' × ' + p.height + '  ·  ' + number(p.frameCount) + ' 프레임';
  const scale = 1080 / Math.min(p.width, p.height);
  canvas.width = Math.round(p.width * scale);
  canvas.height = Math.round(p.height * scale);
  ctx.fillStyle = '#0b0d11';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const checked = parseProject(project);
  el('save').disabled = Array.isArray(checked);
  if (Array.isArray(checked)) return displayIssues(checked);
  const box = {
    x: canvas.width * 0.08, y: canvas.height * 0.15,
    width: canvas.width * 0.84, height: canvas.height * 0.7,
  };
  const layout = layoutBrand(brand, box, canvasMetrics(ctx));
  paintBrand(ctx, layout);
  displayIssues(layout.issues);
}

function loadProject(next) {
  drafts[project.direction.duration === 'v2' ? 'v2' : 'standard'] = project;
  project = structuredClone(next);
  for (const [key, value] of Object.entries(project.brand)) el(key).value = value;
  update();
}

el('v2').onclick = () => {
  if (project.direction.duration === 'v2') return;
  loadProject(drafts.v2);
};
el('standard').onclick = () => {
  if (project.direction.duration === 'v2') loadProject(drafts.standard);
};
for (const aspect of aspects) {
  const button = document.createElement('button');
  const glyph = document.createElement('span');
  glyph.style.aspectRatio = aspect.replace(':', '/');
  glyph.style[aspect === '16:9' ? 'width' : 'height'] = '19px';
  button.append(glyph, aspect);
  button.value = aspect;
  button.onclick = () => {
    project.output.aspect = aspect;
    update();
    showTitle(true);
  };
  el('ratios').append(button);
}
for (const size of sizes) el('size').add(new Option(size.toUpperCase(), size));
for (const rate of rates) el('fps').add(new Option(rate, rate));
for (const d of durations) el('duration').add(new Option(d + '초', d));
const v2duration = new Option('20.767초', 'v2');
v2duration.disabled = true;
v2duration.hidden = true;
el('duration').add(v2duration);
el('duration').onchange = () => { project.direction.duration = Number(el('duration').value); update(); };
el('size').onchange = () => { project.output.size = el('size').value; update(); };
el('fps').onchange = () => { project.output.fps = Number(el('fps').value); update(); };
for (const key of Object.keys(standard.brand)) {
  const input = el(key);
  input.onfocus = () => showTitle(true);
  input.oninput = () => {
    project.brand[key] = input.value;
    showTitle(true);
    update();
  };
}

el('open').onclick = () => el('file').click();
el('file').onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;
  event.target.value = '';
  try {
    const parsed = decodeProject(await file.text());
    if (Array.isArray(parsed)) return displayIssues(parsed);
    loadProject(parsed);
    showTitle(true);
  } catch {
    displayIssues([{ path: 'JSON', reason: '파일을 읽을 수 없습니다.', hint: '다른 파일을 선택하세요.' }]);
  }
};
el('save').onclick = () => {
  const data = new Blob([encodeProject(project)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(data);
  link.download = project.direction.duration === 'v2' ? 'mac-reference.json' : 'mac-project.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 15000);
};

loadProject(standard);
showFrame(current);
