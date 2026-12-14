import {studio as original} from 'legacy/studio.js';
import {studio as revised} from '../src/studio.js';
import {compose as first} from 'legacy/sound.js';
import {compose as second} from '../src/sound.js';
import {DURATION,FPS,FRAMES,wrap} from '../src/timeline.js';
import {mark} from '../src/drawing.js';
const $=id=>document.getElementById(id);
const scenes=[
 ['상판',.88,0],['로고',2.38,2.025],['포트',3.25,2.725],['열림',5.06,3.96],['부팅',6.61,5.86],['키보드',8.42,7.69],
 ['앱 실행',11.75,8.79],['화면 반사',13.23,12.56],['제품명',16.25,14.525],['닫힘',19.14,18.39]
];
function pcmLibrary(){
 let context,source,chosen='mute';
 const tracks=new Map(),pending=new Set();
 function stop(){
   if(source){source.stop();source.disconnect();source=null}
 }
 function render(sound,data){
   const buffer=context.createBuffer(2,data.length/2,48000);
   const l=buffer.getChannelData(0),r=buffer.getChannelData(1);
   for(let i=0;i<l.length;i++){l[i]=data[2*i];r[i]=data[2*i+1]}
   tracks.set(sound,buffer);pending.delete(sound);
 }
 function sync(t,rate,running){
   stop();if(!running||!tracks.has(chosen))return;
   source=context.createBufferSource();
   source.loop=true;source.playbackRate.value=rate;source.buffer=tracks.get(chosen);
   source.connect(context.destination);source.start(0,t);
 }
 function select(sound,ready){
   chosen=sound;stop();
   if(sound==='mute')return;
   context??=new AudioContext();
   context.resume();
   if(tracks.has(sound)){ready();return}
   if(pending.has(sound))return;
   const composer=sound==='v1'?first:second;
   pending.add(sound);
   const finish=data=>{render(sound,data);if(sound===chosen)ready()};
   const code='const data=('+composer.toString()+')(48000,'+DURATION+');postMessage(data,[data.buffer])';
   const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
   try{
     const worker=new Worker(url);
     const release=()=>{worker.terminate();URL.revokeObjectURL(url)};
     worker.onmessage=e=>{release();finish(e.data)};
     worker.onerror=()=>{release();finish(composer(48000,DURATION))};
   }catch{URL.revokeObjectURL(url);finish(composer(48000,DURATION))}
 }
 return {sync,select};
}
function compare(){
 mark($('logo').getContext('2d'),48,48,91,'#f9fbff');
 const a=original($('a')),b=revised($('b'),true);
 const stage=$('stage'),seek=$('seek'),divider=$('divider'),music=pcmLibrary();
 let mode='pair',cut=50,playing=true,dragging=false;
 let elapsed=0,epoch=0,raf,active=-1,rate=1,frameIndex=0,quality=1;
 const now=()=>performance.now()/1000;
 const running=()=>playing&&!dragging&&!document.hidden;
 const current=()=>running()?wrap(elapsed+(now()-epoch)*rate):elapsed;
 const sync=()=>music.sync(current(),rate,running());
 const format=t=>'0:'+t.toFixed(2).padStart(5,'0');
 const panels=[[$('a'),a],[$('b'),b]];
 function size(){
   for(const [canvas,studio] of panels){
     if(!canvas.clientWidth)continue;
     const cap=running()?mode==='pair'?1280:1664:1920;
     const ratio=running()?Math.min(devicePixelRatio*1.18,1.8)*quality:Math.max(devicePixelRatio,1.7);
     const width=Math.min(cap,16*Math.ceil(ratio*canvas.clientWidth/16));
     if(canvas.width!==width||canvas.height!==width*9/16)studio.resize(width,width*9/16);
   }
 }
 function paint(t){
   // Both sources use a common 120 Hz timebase. V1 holds each source frame for two ticks.
   frameIndex=Math.min(FRAMES-1,Math.floor(t*FPS+1e-7));
   if(mode!=='two')a.draw(Math.floor(frameIndex/2)/60);
   if(mode!=='one')b.draw(frameIndex/FPS);
   seek.value=frameIndex;
   seek.style.setProperty('--elapsed',(100*frameIndex/(FRAMES-1))+'%');
   $('stamp').textContent=format(frameIndex/FPS);
   const chapter=scenes.findLastIndex(info=>t>=info[2]);
   if(chapter!==active){
     if(active>=0)$('shots').children[active].removeAttribute('aria-current');
     active=chapter;$('shots').children[chapter].setAttribute('aria-current','true')
   }
 }
 let ticks=0,last=0,sum=0;
 function loop(ms){
   if(!running())return;
   if(last&&ms-last<150){
     sum+=ms-last;
     if(++ticks===36){
       if(sum/ticks>27&&quality>.64){quality*=.82;size()}
       sum=ticks=0;
     }
   }
   last=ms;paint(current());raf=requestAnimationFrame(loop);
 }
 function set(t,play){
   cancelAnimationFrame(raf);last=0;
   elapsed=wrap(t);playing=play;epoch=now();
   document.body.classList.toggle('paused',!playing);
   $('play').setAttribute('aria-label',playing?'일시 정지':'재생');
   if(!document.hidden){size();paint(elapsed)}
   sync();if(running())raf=requestAnimationFrame(loop);
 }
 function view(next){
   mode=next;stage.dataset.mode=next;quality=1;
   for(const button of document.querySelectorAll('[data-view]'))button.setAttribute('aria-pressed',button.dataset.view===mode);
   size();paint(current());window.scrollTo(0,0);
 }
 function boundary(x){
   cut=Math.max(1,Math.min(99,x));
   divider.setAttribute('aria-valuenow',Math.round(cut));stage.style.setProperty('--cut',cut+'%');
 }
 function move(event){
   const rect=stage.getBoundingClientRect();
   boundary((event.clientX-rect.left)*100/rect.width);
 }
 divider.onpointerdown=e=>{e.preventDefault();divider.setPointerCapture(e.pointerId);move(e)};
 divider.onpointermove=e=>{if(divider.hasPointerCapture(e.pointerId))move(e)};
 divider.ondblclick=()=>boundary(50);
 divider.onkeydown=e=>{
   if(['ArrowLeft','ArrowRight'].includes(e.key)){
     e.stopPropagation();e.preventDefault();boundary(cut+(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?10:2))
   }
 };
 for(const button of document.querySelectorAll('[data-view]'))button.onclick=()=>view(button.dataset.view);
 function toggle(){set(playing?frameIndex/FPS:current(),!playing)}
 function step(n){set((frameIndex+n)/FPS,false)}
 function fullscreen(){
   if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.()
 }
 $('play').onclick=toggle;$('a').onclick=toggle;$('b').onclick=toggle;
 $('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
 $('full').onclick=fullscreen;$('restart').onclick=()=>set(0,true);
 if(!document.fullscreenEnabled)$('full').style.display='none';
 $('rate').onchange=e=>{const time=current();rate=+e.target.value;set(time,playing)};
 $('audio').onchange=e=>music.select(e.target.value,sync);
 seek.onpointerdown=()=>{elapsed=current();dragging=true;cancelAnimationFrame(raf);sync()};
 seek.oninput=()=>{elapsed=(+seek.value)/FPS;if(dragging)paint(elapsed);else set(elapsed,false)};
 const release=()=>{if(dragging){dragging=false;set(elapsed,playing)}};
 window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);
 document.addEventListener('keydown',e=>{
   if(e.ctrlKey||e.metaKey||e.altKey||e.target.tagName==='SELECT')return;
   const k=e.key.toLowerCase();
   if(k===' ')toggle();
   else if(k==='r')set(0,true);
   else if(k==='f')fullscreen();
   else if(k==='arrowleft'||k==='arrowright')step((k==='arrowleft'?-1:1)*(e.shiftKey?120:1));
   else if(k==='1'||k==='2')view(k==='1'?'one':'two');
   else return;
   e.preventDefault()
 });
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden&&playing&&!dragging)elapsed=wrap(elapsed+(now()-epoch)*rate);
   set(elapsed,playing)
 });
 window.addEventListener('resize',()=>{quality=1;size();paint(current())});
 // These thumbnails come directly from the live geometry. No preview assets are loaded.
 b.resize(384,216);
 for(const [label,t,cut] of scenes){
   const btn=document.createElement('button'),preview=document.createElement('canvas');
   preview.width=384;preview.height=216;
   b.draw(t);preview.getContext('2d').drawImage($('b'),0,0);
   btn.append(preview);
   const caption=document.createElement('span'),stamp=document.createElement('small');
   caption.textContent=label;stamp.textContent=format(Math.round(t*FPS)/FPS);caption.append(stamp);btn.append(caption);
   btn.setAttribute('aria-label',label+' '+format(t));btn.onclick=()=>set(Math.round(t*FPS)/FPS,false);
   $('shots').append(btn);
   if(cut){const tick=document.createElement('i');tick.style.left=(cut/DURATION*100)+'%';seek.parentNode.append(tick)}
 }
 size();paint(0);set(0,true);
}
try{compare()}catch(e){$('message').hidden=false;console.error(e)}
