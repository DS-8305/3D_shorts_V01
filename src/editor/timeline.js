export function stepFrame(current,delta,profile) {
  return Math.min(profile.frameCount-1,Math.max(0,current+delta));
}

// Sample the same scene with a small target, then restore the edit frame.
export function thumbnails(studio,source,buttons) {
  studio.resize(136,112);
  for (const [i,cut] of studio.film.cuts.entries()) {
    studio.drawFrame(Math.floor((cut.startFrame+cut.endFrame-1)/2));
    const image=document.createElement('canvas');
    image.width=source.width;
    image.height=source.height;
    image.getContext('2d').drawImage(source,0,0);
    image.setAttribute('aria-hidden','true');
    buttons[i].prepend(image);
  }
}
