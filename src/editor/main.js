import { copyIssues } from '../brand/preflight.js';
import { bindStory } from './story-panel.js';
import { bindPhotoPanel } from './photo-panel.js';
import { isReady,preparePhoto } from '../brand/photo-image.js';
import { bindLibrary } from './library.js';
import { bindQueue } from './batch-panel.js';
import { switchProduct } from './options.js';
import { listTemplates,templateProject } from './gallery.js';
import * as transport from './transport.js';
import { attachStoryboard } from './storyboard.js';
import { createDirectionPanel } from './direction.js';
import reference from '../../fixtures/projects/mac-reference.json';
import { createEditorState } from './state.js';
import { bindFiles } from './project-io.js';
import { productOptions,tubeOptions } from '../products/catalog.js';
import { bindForm,tintCopy } from './form.js';
import { bindAudio } from './audio-panel.js';
import { bindExport } from './export-panel.js';
import { aspects, sizes, rates, durations, resolveProfile } from '../project/profile.js';
import { layoutBrand } from '../brand/layout.js';
import { paintBrand, canvasMetrics } from '../brand/paint.js';

const el = id => document.getElementById(id);
const { frames, player, icons, worker, offlinePlayer, examples } = JSON.parse(el('data').textContent);
const captions = {
  satin: '알루미늄 표면', inlay: '상판 로고', ports: '포트 접사',
  unfold: '화면 열림', keys: '키보드 각인', desktop: '앱 실행', spill: '화면 반사광',
  orbit: '제품 회전 구도', hero: '제품명과 바닥 반사', close: '화면 닫힘',
};
const number = n => n.toLocaleString('ko-KR');
const pressed = (button, on) => button.setAttribute('aria-pressed', String(on));
const canvas = el('preview');
const ctx = canvas.getContext('2d');
const exampleFor=id=>templateProject(id,examples);
const can=exampleFor('can');
let project = structuredClone(can);
transport.initAudio(worker);

const states = {standard:createEditorState(can), v2:createEditorState(reference)};
const keyOf = p=>p.direction.duration==='v2' ? 'v2' : 'standard';
let state=states.standard;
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
  if (document.querySelector('dialog[open]') || event.target.matches('input,textarea,select') || event.altKey || event.ctrlKey || event.metaKey) return;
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
  showPhoto(project);
  storyPanel.sync(project);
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
  const relief=!!project.story?.relief;
  el('mode').hidden = relief || id !== 'macbook';
  el('profile').disabled = v2;
  panel.sync(project);
  showAudio(project.audio);
  el('dimensions').hidden=v2||relief;
  el('cosmeticChooser').hidden=relief||id!=='cosmetic';
  el('cosmeticShape').value=project.product.options.container??'jar';
  el('finish').disabled = v2;
  el('finish').parentElement.firstChild.textContent=relief?'배경 색조':'제품 색상';
  el('finish').value = project.product.options.color;
  el('stage').dataset.product = id;
  for (const button of el('products').children) pressed(button, !relief && button.dataset.product === id);
  el('hint').textContent = relief ? '사진 속 색상과 인쇄를 유지합니다. 사진 구성에서 입체감과 표면 반사를 조절하세요.' : v2 ? 'V2 재생은 원본의 고정 타이틀을 사용합니다.'
    : project.product.options.container==='tint' ? '투명 사각 립 틴트 · 치수는 예시 비율입니다. 제품 색상은 내용물에, 브랜드는 캡에 표시됩니다.'
    : id === 'macbook' ? '문구를 바꾸면 제품 소개 장면에 반영됩니다.'
    : id==='sneaker' ? '배치에서 한 짝이나 한 켤레를 고르세요. 브랜드는 안창에 표시됩니다.'
    : id==='car' ? '차량 동작에서 정차를 고르면 카메라와 조명만 움직입니다.'
    : id==='earbuds' ? '공개 후 설정에서 양쪽 유닛이 돌아가고 케이스가 닫히도록 선택할 수 있습니다.'
    : id==='watch' || id==='smartwatch' ? '시계는 설정한 시작 시각부터 영상 시간에 맞춰 움직입니다.'
    : id === 'phone' ? '브랜드와 문자 로고가 스마트폰 화면에 표시됩니다.'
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
  const overflow=copyIssues(project);
  if (overflow.length) el('export').disabled=true;
  displayIssues(overflow.length?overflow:layout.issues);
}


function refresh(group,at,returning=false) {
  update(group);
  if (mode !== 'live') return;
  el('batch').disabled=el('presetSave').disabled=el('save').disabled;
  if (el('save').disabled) {
    if (returning) transport.render(state.current,undefined,el('seek').valueAsNumber);
    return transport.pause();
  }
  const showWarnings=issues=>{
    if (el('save').disabled) return;
    const warnings=issues.filter(i=>i.path.startsWith('brand.'));
    if (warnings.length) {
      el('export').disabled=true;
      displayIssues(warnings);
    }
  };
  if (group) return transport.schedule(()=>state.current,showWarnings);
  showWarnings(transport.render(project,undefined,at));
}

let loadId=0;
function loadProject(next,at) {
  const request=++loadId;
  if (!isReady(next.story??next.photo)) {
    transport.cancel();
    return preparePhoto(next.story??next.photo).then(()=>{
      if (request===loadId) loadProject(next,at);
    }).catch(error=>{
      if (request===loadId) displayIssues([{path:'photo',reason:error.message,hint:'사진을 다시 선택하세요.'}]);
    });
  }
  el('switchNote').hidden=true;
  state=states[keyOf(next)];
  state.finish();
  project=structuredClone(next);
  form.fill();
  selectView('live',at);
}

function changeProduct(id) {
  // V2 has a separate, fixed timeline. Return to the regular project before
  // changing products, so its reference copy and frame rate cannot leak.
  const previous=states.standard.current;
  if (id===previous.product.id && !previous.story?.relief) return loadProject(previous);
  const next=switchProduct(previous,id);
  const example=exampleFor(previous.product.id).brand;
  const untouched=Object.keys(example).every(k=>example[k]===previous.brand[k]);
  if (untouched) next.brand=exampleFor(id).brand;
  panel.forget(id);
  loadProject(next);
  const note=el('switchNote');
  note.hidden=false;
  note.textContent=previous.direction.overrides.length
    ? '상품이 바뀌어 카메라 키를 초기화했습니다. 실행 취소로 이전 상품과 키를 복구할 수 있어요.'
    : untouched ? '상품에 맞는 예시 문구를 불러왔습니다. 직접 편집한 문구는 다음 상품에도 유지됩니다.'
    : '편집한 문구와 스타일을 유지했습니다. 문구 예시로 이 상품에 맞는 내용을 채울 수 있어요.';
}

for (const item of listTemplates()) {
  const {id}=item;
  const button = document.createElement('button');
  button.dataset.product = id;
  button.title = item.shots.join(' → ')+' · '+item.unsupported+' 미지원';
  const image = new Image();
  image.alt = '';
  image.decoding='async';
  image.src = icons[id];
  button.setAttribute('aria-label',item.name);
  button.append(image,id==='watch'?'바늘시계':item.name);
  button.onclick = () => {
    if (id === project.product.id && project.direction.duration !== 'v2') selectView('live');
    else changeProduct(id);
  };
  el('products').append(button);
}
el('cosmeticShape').onchange=()=>{
  if(project.product.id!=='cosmetic') return;
  const next=structuredClone(project);
  const isTint=el('cosmeticShape').value==='tint';
  const original=exampleFor('cosmetic');
  const sample=project.product.options.container==='tint'?tintCopy:original.brand;
  const untouched=Object.keys(sample).every(k=>sample[k]===next.brand[k]);
  next.product.options=isTint?tubeOptions():productOptions('cosmetic');
  if(untouched) next.brand=isTint?{...tintCopy}:original.brand;
  else next.product.options.color=project.product.options.color;
  if(isTint && next.photo?.mode==='surface') next.photo.mode='ending';
  next.direction.overrides=[];
  panel.forget('cosmetic');
  loadProject(next,0);
};
el('v2').onclick = () => { if (project.direction.duration !== 'v2') loadProject(states.v2.current); };
el('standard').onclick = () => { if (project.direction.duration === 'v2') changeProduct('macbook'); };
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
  el('switchNote').hidden=true;
  if (mode==='shot' || !group) return selectView('live');
  refresh(group);
},finish);
const storyPanel=bindStory({
  read:()=>state.current,pause:transport.cancel,
  load(next) {
    panel.forget(next.product.id);
    loadProject(next,0);
  },
  movie:()=>startMovie(),
});
const showPhoto=bindPhotoPanel({
  multiple:storyPanel.open,
  read:()=>project,pause:transport.cancel,
  change(next) {
    state.finish();
    project=next;
    form.fill();
    selectView('live');
  },
});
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
  loadProject(project.direction.duration==='v2'?reference:exampleFor(project.product.id));
};
function restoreHistory(direction) {
  if (el(direction).disabled) return;
  state[direction]();
  loadProject(state.current,el('seek').valueAsNumber);
}
el('undo').onclick=()=>restoreHistory('undo');
el('redo').onclick=()=>restoreHistory('redo');
document.addEventListener('keydown',event=>{
  if ((!event.ctrlKey && !event.metaKey) || document.querySelector('dialog[open]')) return;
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
const session={read:()=>state.current,pause:transport.pause,load(next) {
  panel.forget(next.product.id);
  loadProject(next);
}};
bindLibrary(session);
bindQueue(session);
const startMovie=bindExport({read:()=>state.current,pause:transport.pause,offlinePlayer,worker});

// A context loss invalidates every GPU resource. Leave the project/history
// intact and rebuild the last valid frame only when the browser restores it.
el('live').addEventListener('webglcontextlost',event=>{
  event.preventDefault();
  transport.close();
  el('renderError').hidden=false;
  el('renderError').textContent='3D 화면 연결이 끊겼습니다. 복구를 기다리세요. 계속되면 JSON 저장 후 브라우저를 다시 여세요.';
});
el('live').addEventListener('webglcontextrestored',()=>{
  requestAnimationFrame(()=>{
    if (mode==='live') transport.render(state.current,undefined,el('seek').valueAsNumber);
    else if (mode==='shot') showFrame(current);
  });
});
loadProject(can);
