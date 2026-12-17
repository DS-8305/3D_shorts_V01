import { applyRecipe, recipes } from '../presets/recipes.js';
import { styles, backgrounds } from '../direction/looks.js';
import { keyLimits } from '../direction/overrides.js';
import { editCamera,retimeStyle } from './camera-panel.js';
import { bindGizmo } from './gizmo.js';
import { onFrame, jump, pause } from './transport.js';

const el = id=>document.getElementById(id);
const fields=Object.keys(keyLimits);
const round=x=>Number(x.toFixed(2));
const settings=p=>({
  aspect:p.output.aspect,duration:p.direction.duration,
  style:p.direction.style,background:p.direction.background,
});
const moves={orbit:'회전',zoom:'줌',macro:'접사'};

export function createDirectionPanel({read,change}) {
  const originals=new Map();
  let film,cut,pose;
  for (const recipe of recipes) {
    const button=document.createElement('button');
    button.dataset.recipe=recipe.id;
    const length=document.createElement('strong');
    length.textContent=recipe.duration+'초';
    const caption=document.createElement('span');
    caption.textContent=recipe.name;
    button.append(length,caption);
    button.title=recipe.aspect+' · '+styles[recipe.style].name+' · '+backgrounds[recipe.background];
    button.onclick=()=>{
      const p=read();
      if (!originals.has(p.product.id)) originals.set(p.product.id,settings(p));
      change(applyRecipe(p,recipe.id));
    };
    el('recipes').append(button);
  }
  el('restore').onclick=()=>{
    const p=structuredClone(read());
    const { aspect,...direction }=originals.get(p.product.id);
    p.output.aspect=aspect;
    Object.assign(p.direction,direction);
    originals.delete(p.product.id);
    change(p);
  };
  for (const [id,values] of [['style',styles],['background',backgrounds]]) {
    for (const [value,item] of Object.entries(values)) el(id).add(new Option(item.name ?? item,value));
    el(id).onchange=()=>{
      const p=structuredClone(read());
      if (id==='style') return change(retimeStyle(p,el(id).value));
      p.direction[id]=el(id).value;
      change(p);
    };
  }

  function sync(project) {
    const v2=project.direction.duration==='v2';
    el('direction').hidden=v2;
    el('live').classList.toggle('editing',!v2 && el('keyEditor').open);
    const solid=!!project.story?.relief?.solid;
    el('spinPanel').hidden=!solid || v2;
    if (v2) return;
    const relief=!!project.story?.relief;
    el('yaw').min=relief&&!solid?-24:keyLimits.yaw[0];
    el('yaw').max=relief&&!solid?24:keyLimits.yaw[1];
    el('el').max=relief?18:keyLimits.el[1];
    const config=settings(project);
    el('style').value=config.style;
    el('background').value=config.background;
    el('restore').disabled=!originals.has(project.product.id);
    for (const [i,recipe] of recipes.entries()) {
      el('recipes').children[i].setAttribute('aria-pressed',Object.entries(config).every(([k,v])=>v===recipe[k]));
    }
  }

  const overrides=()=>read().direction.overrides;
  const edit=key=>editCamera(read(),cut.id,key);
  function commit(next) {
    if (Array.isArray(next)) {
      el('keyError').textContent=next[0].hint;
      el('keyError').hidden=false;
      return;
    }
    change(next,pose.frame);
  }
  const value=name=>name==='fov' ? pose.baseFov : pose[name];
  bindGizmo({
    snapshot() {
      const key={frame:pose.frame-cut.startFrame,easing:el('easing').value};
      for (const field of fields) key[field]=round(value(field));
      return {key,profile:film.profile,dist:pose.dist};
    },
    edit,commit,
  });
  function drawCuts() {
    const list=el('cuts');
    list.replaceChildren();
    for (const c of film.cuts) {
      const button=document.createElement('button');
      button.dataset.cut=c.id;
      button.dataset.locked=c.locked;
      const length=c.endFrame-c.startFrame;
      button.style.flexGrow=length;
      button.textContent=c.label;
      const timing=document.createElement('span');
      timing.textContent=(length/film.profile.fps).toFixed(1)+'초';
      button.append(timing);
      button.title=c.target.label+' · '+moves[c.move]+' · '+c.startFrame+'–'+(c.endFrame-1);
      button.onclick=()=>{
        const edit=overrides().find(k=>k.cutId===c.id && k.frame<length);
        jump(c.startFrame+(edit?.frame ?? Math.floor((length-1)/2)));
      };
      list.append(button);
    }
    el('keyList').replaceChildren();
    for (const key of overrides()) {
      const c=film.cuts.find(c=>c.id===key.cutId);
      const item=document.createElement('div');
      const button=document.createElement('button');
      button.textContent=(c?.label || key.cutId)+' +'+key.frame;
      button.disabled=!c || c.startFrame+key.frame>=c.endFrame;
      button.onclick=()=>jump(c.startFrame+key.frame);
      const remove=document.createElement('button');
      remove.textContent='×';
      remove.title=button.textContent+' 키 잠금 해제';
      remove.setAttribute('aria-label',remove.title);
      remove.onclick=()=>commit(editCamera(read(),key.cutId,{remove:true,frame:key.frame}));
      item.append(button,remove);
      el('keyList').append(item);
    }
    el('notice').hidden=!film.issues.length;
    el('notice').textContent=film.issues.map(i=>i.reason+' '+i.hint).join('\n');
  }

  const spinButtons=[...el('spinPanel').querySelectorAll('button')];
  const spinFrame=(c,degrees)=>c.startFrame+Math.round(degrees*(c.endFrame-1-c.startFrame)/360);
  function spinJump(degree){
    const c=film?.cuts.find(c=>c.id==='action');
    if(!c) return;
    jump(spinFrame(c,degree));
  }
  el('spinSeek').oninput=e=>spinJump(e.target.valueAsNumber);
  spinButtons.forEach((b,i)=>{b.onclick=()=>spinJump(90*i);});

  onFrame((next,sample)=>{
    const changed=film!==next;
    pose=sample;
    film=next;
    if (changed) drawCuts();
    if (changed || cut!==film.cuts[pose.part]) {
      cut=film.cuts[pose.part];
      for (const b of el('cuts').children) b.setAttribute('aria-pressed',b.dataset.cut===cut.id);
      el('unpin').disabled=!overrides().some(k=>k.cutId===cut.id);
    }
    if(!el('spinPanel').hidden){
      const turn=cut.id==='action';
      el('spinSeek').value=turn?Math.round(pose.phase*360):0;
      el('spinAngle').value=Math.round(pose.yaw)+'°';
      for(const [i,b] of spinButtons.entries()){
        b.setAttribute('aria-pressed',turn && pose.frame===spinFrame(cut,i*90));
      }
    }
    el('cutInfo').textContent=cut.target.label+' · '+moves[cut.move]+' · #'+pose.frame;
    el('keyError').hidden=true;
    for (const name of fields) el(name).value=round(value(name));
    el('easing').value=pose.easing ?? 'smooth';
  });

  for (const name of fields) {
    const [low,high]=keyLimits[name];
    el(name).min=low;
    el(name).max=high;
    el(name).onfocus=pause;
  }
  el('cutStart').onclick=()=>jump(cut.startFrame);
  el('cutEnd').onclick=()=>jump(cut.endFrame-1);
  el('pinKey').onclick=()=>{
    if (!pose) return;
    const key={frame:pose.frame-cut.startFrame,easing:el('easing').value};
    for (const field of fields) {
      const input=el(field);
      if (!Number.isFinite(input.valueAsNumber) || !input.checkValidity()) {
        el('keyError').hidden=false;
        el('keyError').textContent=input.parentElement.textContent+' 값은 '+input.min+'~'+input.max+' 범위로 입력하세요.';
        return;
      }
      key[field]=input.valueAsNumber;
    }
    commit(edit(key));
  };
  el('unpin').onclick=()=>commit(edit({clear:true}));
  return {sync,forget:id=>originals.delete(id)};
}
