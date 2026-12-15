import can from '../../fixtures/projects/can.json';
import cosmetic from '../../fixtures/projects/cosmetic.json';
import { catalog } from '../products/catalog.js';
import * as transport from './transport.js';
import { attachStoryboard } from './storyboard.js';
import { createDirectionPanel } from './direction.js';
import standard from '../../fixtures/projects/mac-default.json';
import reference from '../../fixtures/projects/mac-reference.json';
import { createEditorState } from './state.js';
import { bindFiles } from './project-io.js';
import { bindForm } from './form.js';
import { bindAudio } from './audio-panel.js';
import { bindExport } from './export-panel.js';
import { aspects, sizes, rates, durations, resolveProfile } from '../project/profile.js';
import { layoutBrand } from '../brand/layout.js';
import { paintBrand, canvasMetrics } from '../brand/paint.js';

const el = id => document.getElementById(id);
const { frames, player, icons, worker, offlinePlayer } = JSON.parse(el('data').textContent);
const captions = {
  satin: '알루미늄 표면', inlay: '상판 로고', ports: '포트 접사',
  unfold: '화면 열림', keys: '키보드 각인', desktop: '앱 실행', spill: '화면 반사광',
  orbit: '제품 회전 구도', hero: '제품명과 바닥 반사', close: '화면 닫힘',
};
const number = n => n.toLocaleString('ko-KR');
const pressed = (button, on) => button.setAttribute('aria-pressed', String(on));
const canvas = el('preview');
const ctx = canvas.getContext('2d');
let project = structuredClone(can);
transport.initAudio(worker);
const defaults = { macbook: standard, v2: reference, can, cosmetic };
const states = Object.fromEntries(Object.entries(defaults).map(([k,p])=>[k,createEditorState(p)]));
const keyOf = p=>p.direction.duration==='v2' ? 'v2' : p.product.id;
let state=states.can;
let current = frames.findIndex(f => f.name === 'hero');
let mode = 'live';

function selectView(view,at) {
  const returning = mode !== 'live' && view === 'live';
  mode = view;
  const comparison = view === 'shot';
  for (const tab of ['shot','title','live']) pressed(el(tab + 'Tab'), tab === view);
  el('stage').dataset.mode = view;
  el('viewOptions').hidden = view !== 'live';
  el('safe').hidden = project.direction.duration==='v2';
  el('transport').hidden = view !== 'live';
  el('timeline').hidden = view !== 'live' || project.direction.duration==='v2';
  el('openBoard').hidden = el('timeline').hidden;
  el('live').hidden = view === 'title';
  canvas.hidden = view !== 'title';
  for (const id of ['frame','split','compareBar','strip']) el(id).hidden = !comparison;
  el('play').hidden = !comparison || !player;
  el('viewerNote').textContent = {
    live: '스페이스바로 재생하거나 멈추세요. 방향키로 한 프레임씩 이동할 수 있습니다.',
    title: '선택한 화면비에 맞춰 문구와 색상을 확인하세요.',
    shot: '경계선을 움직여 노트북 V2 원본과 새 렌더러의 동일 시점을 비교하세요.',
  }[view];
  if (view === 'title') transport.close();
  if (view === 'live') refresh(undefined,at,returning);
  if (view === 'title') update();
}

function showFrame(index) {
  selectView('shot');
  current = (index + frames.length) % frames.length;
  const f = frames[current];
  const caption = f.name === 'unfold' ? (f.frame === 607 ? '키보드 반사' : '부팅 화면') : captions[f.name];
  el('caption').textContent = caption;
  el('position').textContent = f.seconds.toFixed(2) + ' s   /   #' + f.frame;
  el('count').textContent = String(current + 1).padStart(2, '0') + ' / ' + frames.length;
  el('frame').src = f.image;
  el('frame').alt = caption;
  transport.render(reference, f.seconds);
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

el('shotTab').onclick = () => showFrame(current);
el('titleTab').onclick = () => selectView('title');
el('liveTab').onclick = () => selectView('live');
el('prev').onclick = () => showFrame(current - 1);
el('next').onclick = () => showFrame(current + 1);
el('wipe').oninput = () => el('stage').style.setProperty('--split', el('wipe').value + '%');
document.addEventListener('keydown', event => {
  if (el('boardDialog').open || el('exportDialog').open || event.target.matches('input,textarea,select') || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.code === 'Space' && mode === 'live' && !event.target.matches('button:focus-visible')) {
    event.preventDefault();
    transport.toggle();
  }
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    const delta = event.key === 'ArrowLeft' ? -1 : 1;
    if (mode === 'shot') showFrame(current + delta);
    if (mode === 'live') transport.step(delta);
  }
});
el('expand').hidden = !document.fullscreenEnabled;
el('expand').onclick = () => el('stage').requestFullscreen();
if (player) {
  const url = URL.createObjectURL(new Blob([player], { type: 'text/html' }));
  el('play').onclick = () => window.open(url, '_blank', 'noopener');
}

function displayIssues(issues) {
  form.validate(issues);
  el('recover').hidden = !issues.length;
  el('errors').hidden = !issues.length;
  el('hint').hidden = Boolean(issues.length);
  el('errors').textContent = issues.map(i => i.path + ' · ' + i.reason + ' ' + i.hint).join('\n');
}


function historyButtons() {
  el('undo').disabled=!state.canUndo;
  el('redo').disabled=!state.canRedo;
}

function update(group) {
  const issues=state.apply(project,group);
  historyButtons();
  el('save').disabled=Boolean(issues.length);
  el('export').disabled=Boolean(issues.length) && !el('export').hasAttribute('data-busy');
  if (issues.length) {
    displayIssues(issues);
    return;
  }
  const { output, direction, brand } = project;
  const v2 = direction.duration === 'v2';
  pressed(el('standard'), !v2);
  pressed(el('v2'), v2);
  const id = project.product.id;
  el('mode').hidden = id !== 'macbook';
  el('profile').disabled = v2;
  panel.sync(project);
  showAudio(project.audio);
  el('dimensions').hidden=v2;
  el('finish').disabled = v2;
  el('finish').value = project.product.options.color;
  el('stage').dataset.product = id;
  for (const button of el('products').children) pressed(button, button.dataset.product === id);
  el('hint').textContent = v2 ? 'V2 재생은 원본의 고정 타이틀을 사용합니다.'
    : id === 'macbook' ? '문구를 바꾸면 제품 소개 장면에 반영됩니다.'
    : '문구를 바꾸면 상품 라벨과 타이틀에 반영됩니다.';
  for (const button of el('ratios').children) pressed(button, button.value === output.aspect);
  el('size').value = output.size;
  el('fps').value = output.fps;
  el('duration').value = direction.duration;
  el('hex').textContent = brand.color.toUpperCase();
  const p = resolveProfile(output, direction.duration);
  el('spec').textContent = '출력  ' + p.width + ' × ' + p.height + '  ·  ' + number(p.frameCount) + ' 프레임';
  const scale = 1080 / Math.min(p.width, p.height);
  canvas.width = Math.round(p.width * scale);
  canvas.height = Math.round(p.height * scale);
  ctx.fillStyle = '#0b0d11';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const box = {
    x: canvas.width * 0.08, y: canvas.height * 0.15,
    width: canvas.width * 0.84, height: canvas.height * 0.7,
  };
  const layout = layoutBrand(brand, box, canvasMetrics(ctx));
  paintBrand(ctx, layout);
  displayIssues(layout.issues);
}


function refresh(group,at,returning=false) {
  update(group);
  if (mode !== 'live') return;
  if (el('save').disabled) {
    if (returning) transport.render(state.current,undefined,el('seek').valueAsNumber);
    return transport.pause();
  }
  const showWarnings=issues=>{
    if (el('save').disabled) return;
    const warnings=issues.filter(i=>i.path.startsWith('brand.'));
    if (warnings.length) displayIssues(warnings);
  };
  if (group) return transport.schedule(()=>state.current,showWarnings);
  showWarnings(transport.render(project,undefined,at));
}

function loadProject(next,at) {
  state=states[keyOf(next)];
  state.finish();
  project=structuredClone(next);
  form.fill();
  selectView('live',at);
}

for (const [id, item] of Object.entries(catalog)) {
  const button = document.createElement('button');
  button.dataset.product = id;
  const image = new Image();
  image.alt = '';
  image.src = icons[id];
  button.append(image, item.name);
  button.onclick = () => {
    if (id === project.product.id && project.direction.duration !== 'v2') selectView('live');
    else loadProject(states[id].current);
  };
  el('products').append(button);
}
el('v2').onclick = () => { if (project.direction.duration !== 'v2') loadProject(states.v2.current); };
el('standard').onclick = () => { if (project.direction.duration === 'v2') loadProject(states.macbook.current); };
for (const aspect of aspects) {
  const button = document.createElement('button');
  const glyph = document.createElement('span');
  glyph.style.aspectRatio = aspect.replace(':', '/');
  glyph.style[aspect === '16:9' ? 'width' : 'height'] = '19px';
  button.append(glyph, aspect);
  button.value = aspect;
  button.onclick = () => {
    project.output.aspect = aspect;
    selectView('live');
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

el('duration').onchange = () => { project.direction.duration = Number(el('duration').value); selectView('live'); };
el('size').onchange = () => { project.output.size = el('size').value; selectView('live'); };
el('fps').onchange = () => { project.output.fps = Number(el('fps').value); selectView('live'); };
const finish=()=>state.finish();
const form=bindForm(()=>project,group=>{
  if (mode==='shot' || !group) return selectView('live');
  refresh(group);
},finish);
const showAudio=bindAudio(()=>project.audio,(next,group)=>{
  const changed=next.track!==project.audio.track;
  project.audio=next;
  showAudio(next);
  if (state.apply(project,group).length) return;
  historyButtons();
  transport.updateAudio(next,changed);
},finish);

bindFiles({
  read:()=>state.current,
  load(next) {
    panel.forget(next.product.id);
    loadProject(next);
  },
  errors:displayIssues,
});
el('recover').onclick=()=>loadProject(state.current,el('seek').valueAsNumber);
el('new').onclick=()=>{
  panel.forget(project.product.id);
  loadProject(defaults[keyOf(project)]);
};
function restoreHistory(direction) {
  if (el(direction).disabled) return;
  state[direction]();
  loadProject(state.current,el('seek').valueAsNumber);
}
el('undo').onclick=()=>restoreHistory('undo');
el('redo').onclick=()=>restoreHistory('redo');
document.addEventListener('keydown',event=>{
  if ((!event.ctrlKey && !event.metaKey) || el('boardDialog').open || el('exportDialog').open) return;
  if (event.target.matches('input[type=text],textarea,input[type=number]')) return;
  if (!['KeyZ','KeyY'].includes(event.code)) return;
  event.preventDefault();
  restoreHistory(event.shiftKey || event.code==='KeyY' ? 'redo' : 'undo');
});

const panel = createDirectionPanel({
  read:()=>project,
  change(next,frame) {
    project=next;
    selectView('live',frame);
  },
});

attachStoryboard();
bindExport({read:()=>state.current,pause:transport.pause,offlinePlayer,worker});
loadProject(can);
