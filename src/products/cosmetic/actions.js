export function jarSize(o) {
  const radius=o.widthMm/20,h=o.heightMm/10;
  return {radius,h,shoulder:h*.598,neckRadius:radius*.827,lidInner:radius*.886};
}

export function lidPose({shoulder,h},lift) {
  return {y:shoulder+h*(.012+.64*lift),rotation:-Math.PI*2*lift,visible:lift>.10};
}

export function sampleCosmetic(swirl,pose) {
  swirl.visible=pose.visible;
}
