import { composeScore } from './score.js';
import { composeEffects } from './events.js';

// Both the editor and the file mixer use the same two peak-bounded stems.
export function composeStems(film,track,rate=48000) {
  return { music:composeScore(film,{track},rate),effects:composeEffects(film,rate),rate };
}

export function mixFilmAudio(film,audio,rate=48000,stems) {
  const length=2*Math.round(film.profile.frameCount*rate/film.profile.fps);
  const pcm=new Float32Array(length);
  if (audio.muted) return pcm;
  const {music,effects}=stems ?? composeStems(film,audio.track,rate);
  for (let i=0;i<length;i++) pcm[i]=music[i]*audio.musicGain+effects[i]*audio.fxGain;
  return pcm;
}
