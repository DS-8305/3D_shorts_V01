import {studio} from './studio.js';
import {compose} from './sound.js';
import {DURATION,FPS,wrap} from './timeline.js';

const $=id=>document.getElementById(id);
const canvas=$('film');
const capture=new URLSearchParams(location.search).get('capture')==='1';
try{
 const render=studio(canvas,!capture);
 if(capture){
   render.resize(innerWidth,innerHeight);render.draw(0);
   window.drawFrame=t=>{render.draw(t);return canvas.toDataURL('image/jpeg',.972)};
 }else player(render)
}catch(e){$('notice').hidden=false;console.error(e)}
function player({draw,resize}){
 let playing=true,muted=true,scrubbing=false,startTime=0,position=0,quality=1;
 let context,buffer,voice,worker,track,raf,idleTimer;
 const seek=$('seek'),nav=document.querySelector('nav');
 const now=()=>performance.now()/1000;
 const running=()=>playing&&!document.hidden&&!scrubbing;
 const current=()=>running()?wrap(position+now()-startTime):position;
 const label=(id,action,key)=>{
   $(id).title=action+' ('+key+')';$(id).setAttribute('aria-label',action);
 };
 const hide=(id,state)=>$(id).toggleAttribute('hidden',state);
 const reveal=()=>{
   document.body.classList.remove('idle');
   clearTimeout(idleTimer);
   if(playing&&!scrubbing)idleTimer=setTimeout(()=>document.body.classList.add('idle'),1800);
 };
 function redraw(t){
   draw(t,running()?exposure:1);seek.value=t;
   seek.style.setProperty('--progress',t/DURATION*100+'%');
   const text='0:'+String(Math.floor(t)).padStart(2,'0');
   if($('elapsed').value!==text)$('elapsed').value=text;
 }
 function size(){
   let w=Math.min(1920,Math.round(canvas.clientWidth*devicePixelRatio));
   w=Math.max(16,Math.round(w*quality/16)*16);
   resize(w,w*9/16);
 }
 let last=0,spent=0,frames=0,exposure=1;
 function frame(ms){
   if(!running())return;
   // Seconds drive the camera even if the monitor runs at 75, 120 or 144 Hz.
   // Downsample the interactive viewport, never the offline frames.
   if(last&&ms-last<120){
      spent+=ms-last;
      exposure+=.08*(Math.min(2.3,Math.max(1,(ms-last)*FPS/1000))-exposure);
      if(++frames>=24){
        if(spent/frames>21&&canvas.width>1100){quality*=.86;size()}
        spent=frames=0;
      }
   }
   last=ms;
   redraw(current());raf=requestAnimationFrame(frame);
 }
 function syncSound(){
   if(voice){voice.stop();voice.disconnect();voice=null}
   if(muted||!running()||!context||!track)return;
   if(!buffer){
     buffer=context.createBuffer(2,track.length/2,48000);
     const l=buffer.getChannelData(0),r=buffer.getChannelData(1);
     for(let j=0;j<l.length;j++){l[j]=track[j*2];r[j]=track[j*2+1]}
   }
   voice=context.createBufferSource();voice.buffer=buffer;voice.loop=true;
   voice.connect(context.destination);voice.start(0,current());
 }
 function resume(t=position){
   cancelAnimationFrame(raf);
   position=wrap(t);startTime=now();last=0;
   hide('pauseIcon',!playing);hide('playIcon',playing);
   label('play',playing?'일시 정지':'재생','Space');
   reveal();
   if(!document.hidden){
     syncSound();redraw(position);
     if(running())raf=requestAnimationFrame(frame);
   }else syncSound()
 }
 function toggle(){const t=current();playing=!playing;resume(t)}
 function rewind(){playing=true;resume(0)}
 async function audio(){
   if(muted){
     context??=new AudioContext();
     await context.resume();
   }
   muted=!muted;
   hide('mutedIcon',!muted);hide('soundIcon',muted);label('audio',muted?'소리 켜기':'소리 끄기','M');
   reveal();syncSound()
 }
 function fullscreen(){
   if(document.fullscreenElement)document.exitFullscreen();
   else document.documentElement.requestFullscreen?.();
 }
 function seekTo(){
    position=Math.min(DURATION-1/FPS,+seek.value);
    if(scrubbing)redraw(position);else resume(position);
 }
 seek.max=DURATION;
 seek.addEventListener('pointerdown',()=>{
   position=current();scrubbing=true;cancelAnimationFrame(raf);reveal();syncSound()
 });
 for(let name of ['pointerup','pointercancel'])window.addEventListener(name,()=>{
   if(scrubbing){scrubbing=false;resume()}
 });
 seek.addEventListener('input',seekTo);
 $('play').onclick=toggle;$('replay').onclick=rewind;$('audio').onclick=audio;$('expand').onclick=fullscreen;
 if(!document.fullscreenEnabled)$('expand').hidden=true;
 document.addEventListener('fullscreenchange',()=>{
   const full=!!document.fullscreenElement;
   hide('fullIcon',full);hide('exitIcon',!full);label('expand',full?'전체 화면 종료':'전체 화면','F');reveal();
 });
 document.addEventListener('keydown',e=>{
   if(e.ctrlKey||e.metaKey||e.altKey)return;
   const k=e.key.toLowerCase();
   if(k===' '&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible')&&!document.body.classList.contains('idle'))return;
   if(k===' '||k==='k')toggle();
   else if(k==='r'||k==='home')rewind();
   else if(k==='m')audio();
   else if(k==='f')fullscreen();
   else if(k==='arrowleft'||k==='arrowright')resume(current()+(k==='arrowleft'?-1:1)*(e.shiftKey?1/FPS:1));
   else return;
   e.preventDefault()
 });
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden&&playing&&!scrubbing)position=wrap(position+now()-startTime);
   resume()
 });
 canvas.addEventListener('click',e=>{if(e.pointerType==='touch')reveal();else toggle()});
 for(let name of ['pointermove','pointerdown','focusin'])document.addEventListener(name,reveal);
 window.addEventListener('resize',()=>{quality=1;size();redraw(current())});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();position=current();playing=false;syncSound();$('notice').hidden=false});
 canvas.addEventListener('webglcontextrestored',()=>{$('notice').hidden=true;resume()});
 // Compile the glass, light-map, optics and title passes before starting the clock.
 resize(320,180);draw(6.6);draw(16.2);nav.hidden=false;size();draw(0);resume(0);
 // Pre-synthesise locally off the drawing thread. No audio plays until a user gesture.
 try{
   const code='const pcm=('+compose.toString()+')(48000,'+DURATION+');postMessage(pcm,[pcm.buffer])';
   const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
   worker=new Worker(url);worker.onmessage=e=>{
     track=e.data;syncSound();worker.terminate();URL.revokeObjectURL(url)
   };
   worker.onerror=()=>{worker.terminate();URL.revokeObjectURL(url);track=compose(48000,DURATION);syncSound()}
 }catch{track=compose(48000,DURATION)}
}
