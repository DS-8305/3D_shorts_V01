export const toggleMute=audio=>({...audio,muted:!audio.muted});

export function bindAudio(read,change,finish) {
  const el=id=>document.getElementById(id);
  const keys=['musicGain','fxGain'];
  for (const key of keys) {
    el(key).oninput=()=>change({...read(),[key]:el(key).valueAsNumber/100},key);
    el(key).onchange=finish;
  }
  el('track').onchange=()=>change({...read(),track:el('track').value});
  el('mute').onclick=()=>change(toggleMute(read()));
  return audio=>{
    el('track').value=audio.track;
    for (const key of keys) {
      const n=Math.round(audio[key]*100);
      el(key).value=n;
      el(key+'Value').textContent=n+'%';
    }
    el('mute').setAttribute('aria-pressed',String(audio.muted));
    el('mute').textContent=audio.muted ? '소리 켜기' : '음소거';
  };
}
