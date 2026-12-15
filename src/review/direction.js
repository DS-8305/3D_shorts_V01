import { applyRecipe, recipes } from '../presets/recipes.js';
import { styles, backgrounds } from '../direction/looks.js';
import { keyLimits } from '../direction/overrides.js';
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
      p.direction[id]=el(id).value;
      change(p);
    };
  }

  function sync(project) {
    const v2=project.direction.duration==='v2';
    el('direction').hidden=v2;
    if (v2) return;
    const config=settings(project);
    el('style').value=config.style;
    el('background').value=config.background;
    el('restore').disabled=!originals.has(project.product.id);
    for (const [i,recipe] of recipes.entries()) {
      el('recipes').children[i].setAttribute('aria-pressed',Object.entries(config).every(([k,v])=>v===recipe[k]));
    }
  }

  const overrides=()=>read().direction.overrides;
  function replace(edits) {
    const p=structuredClone(read());
    p.direction.overrides=edits;
    change(p,pose.frame);
  }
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
    for (const [i,key] of overrides().entries()) {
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
      remove.onclick=()=>replace(overrides().filter((_,index)=>i!==index));
      item.append(button,remove);
      el('keyList').append(item);
    }
    el('notice').hidden=!film.issues.length;
    el('notice').textContent=film.issues.map(i=>i.reason+' '+i.hint).join('\n');
  }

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
    el('cutInfo').textContent=cut.target.label+' · '+moves[cut.move]+' · #'+pose.frame;
    el('keyError').hidden=true;
    for (const name of fields) el(name).value=round(pose[name]);
  });

  for (const name of fields) {
    const [low,high]=keyLimits[name];
    el(name).min=low;
    el(name).max=high;
    el(name).onfocus=pause;
  }
  el('pinKey').onclick=()=>{
    if (!pose) return;
    const edit={cutId:cut.id,frame:pose.frame-cut.startFrame};
    for (const field of fields) {
      const input=el(field);
      if (!Number.isFinite(input.valueAsNumber) || !input.checkValidity()) {
        el('keyError').hidden=false;
        el('keyError').textContent=input.parentElement.textContent+' 값은 '+input.min+'~'+input.max+' 범위로 입력하세요.';
        return;
      }
      edit[field]=input.valueAsNumber;
    }
    replace([...overrides().filter(k=>k.cutId!==edit.cutId || k.frame!==edit.frame),edit]);
  };
  el('unpin').onclick=()=>replace(overrides().filter(k=>k.cutId!==cut.id));
  return {sync,forget:id=>originals.delete(id)};
}
