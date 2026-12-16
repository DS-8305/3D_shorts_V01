import { copyHint } from '../brand/preflight.js';
import { zones } from '../direction/titles.js';

function withGuides(source,profile) {
  const canvas=document.createElement('canvas');
  canvas.width=profile.width;
  canvas.height=profile.height;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(source,0,0);
  const unit=Math.min(profile.width,profile.height)/1080;
  ctx.lineWidth=3*unit;
  ctx.setLineDash([12*unit,8*unit]);
  const {box,reserved}=zones(profile);
  for (const [area,color] of [[box,'#c5ff96'],[reserved,'#f2f6ff']]) {
    ctx.strokeStyle=color;
    ctx.strokeRect(area.x,area.y,area.width,area.height);
  }
  return canvas;
}

// Capture synchronously in the same task as WebGL rendering. No animation,
// controls or playback clock participate in this mode.
export function createFrameReader(studio,canvas) {
  const overflow=studio.issues?.find(i=>i.path.startsWith('brand.'));
  if (overflow) throw Error(copyHint(overflow));
  return ({index,png=false,title='auto',guides=false,automatic=false})=>{
    let opacity=title==='on' ? 1 : title==='off' ? 0 : undefined;
    if (automatic && title==='auto' && studio.film?.titles[0].dedicated) opacity=0;
    const pose=studio.drawFrame(index,studio.film,opacity);
    if (studio.context?.renderer.getContext().isContextLost()) {
      throw Error('그래픽 연결이 끊겼습니다. 브라우저를 다시 시작한 뒤 내보내세요.');
    }
    const output=png && guides ? withGuides(canvas,studio.profile) : canvas;
    const url=output.toDataURL(png ? 'image/png':'image/jpeg',.98);
    if (!url.startsWith('data:image/')) throw new Error('프레임을 읽을 수 없습니다.');
    return {index:pose.frame ?? index,width:output.width,height:output.height,
      titleOpacity:opacity ?? pose.title,data:url.slice(url.indexOf(',')+1)};
  };
}
