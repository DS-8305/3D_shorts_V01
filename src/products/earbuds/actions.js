export const budEvents={
  show:[['unseal',.02],['leftBud',.26],['rightBud',.47]],
  return:[['unseal',.02],['leftBud',.20],['rightBud',.34],['dockRight',.71],['dockLeft',.82],['seal',.98]],
};

function ease(x,a,b) {
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
  return t*t*(3-2*t);
}

export function sampleEarbuds(t,mode) {
  if (mode==='return') return {
    cover:ease(t,.01,.18)-ease(t,.84,.995),
    left:ease(t,.19,.40)-ease(t,.675,.83),
    right:ease(t,.33,.53)-ease(t,.565,.715),
  };
  return {cover:ease(t,.015,.24),left:ease(t,.25,.56),right:ease(t,.46,.77)};
}
