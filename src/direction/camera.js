const components = ['yaw','el','dist','fov','focusOffset','roll','aperture'];
const blend = (a,b,t) => a+(b-a)*t;
export const arc = (a,b) => ((b-a)%360+540)%360-180;

export function validateKeys(keys, cut) {
  let last = cut.startFrame-1;
  for (const k of keys) {
    if (!Number.isInteger(k.frame) || k.frame<=last || k.frame>=cut.endFrame) throw new RangeError('중복 또는 범위 밖 카메라 키');
    if (!components.every(p => Number.isFinite(k[p])) || k.focus?.length!==3 || !k.focus.every(Number.isFinite)
      || k.dist < (cut.minDistance ?? 4) || k.dist+k.focusOffset<=0 || k.fov<10 || k.fov>85 || Math.abs(k.el)>=90) {
      throw new RangeError('잘못된 카메라 거리, 위치 또는 화각');
    }
    last=k.frame;
  }
  if (keys[0]?.frame!==cut.startFrame || last!==cut.endFrame-1) throw new RangeError('첫 키와 마지막 키가 필요합니다.');
}

// The lens also asks for subframes inside a cut. Hold the last pose until the cut.
export function sampleCamera(keys, frame, cut) {
  validateKeys(keys,cut);
  if (!Number.isFinite(frame) || frame<cut.startFrame || frame>=cut.endFrame) throw new RangeError('카메라 키 범위 밖입니다.');
  const i = keys.findIndex(k => k.frame > frame);
  const a = i<0 ? keys.at(-1) : keys[i-1];
  if (frame===a.frame || i<0) return { ...a, focus:[...a.focus] };
  const b=keys[i];
  const x=(frame-a.frame)/(b.frame-a.frame);
  const t=({linear:x,in:x*x,out:x*(2-x)})[a.easing] ?? x*x*(3-2*x);
  const pose={ frame, focus:a.focus.map((v,j) => blend(v,b.focus[j],t)) };
  for (const p of components) pose[p]=blend(a[p],b[p],t);
  for (const [p,base] of Object.entries({panX:0,panY:0,zoom:1})) {
    if (p in a || p in b) pose[p]=blend(a[p] ?? base,b[p] ?? base,t);
  }
  if (a.easing) pose.easing=a.easing;
  pose.yaw=a.yaw+arc(a.yaw,b.yaw)*t;
  return pose;
}
