import { zones } from '../direction/titles.js';

export function guideRect(profile,w,h) {
  const scale=Math.min(w/profile.width,h/profile.height);
  const width=profile.width*scale,height=profile.height*scale;
  return {left:(w-width)/2,top:(h-height)/2,width,height};
}

export function placeGuides(el,profile,w,h) {
  const rect=guideRect(profile,w,h);
  for (const [key,n] of Object.entries(rect)) el.style[key]=n+'px';
  const {box,reserved}=zones(profile);
  for (const [i,b] of [box,reserved].entries()) {
    Object.assign(el.children[i].style,{
      left:b.x/profile.width*100+'%',top:b.y/profile.height*100+'%',
      width:b.width/profile.width*100+'%',height:b.height/profile.height*100+'%',
    });
  }
}
