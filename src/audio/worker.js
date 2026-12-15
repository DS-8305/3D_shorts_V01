import { composeStems } from './mix.js';

self.onmessage=({data:{film,track}})=>{
  const stems=composeStems(film,track);
  self.postMessage(stems,[stems.music.buffer,stems.effects.buffer]);
};
