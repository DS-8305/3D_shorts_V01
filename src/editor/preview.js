export function previewSize(width,height,quality,dpr=1) {
  const scale=Math.min(2,dpr)*(quality==='light' ? .62 : 1);
  return {width:Math.max(1,Math.round(width*scale)),height:Math.max(1,Math.round(height*scale))};
}

// Count frames actually drawn, not just animation callbacks.
export function monitorPreview(output,quality,resize) {
  let started,count,reduced=false;
  const mode=()=>quality.value==='auto' ? (reduced ? 'light' : 'high') : quality.value;
  function reset() {
    started=performance.now();
    count=0;
    output.textContent='정지';
  }
  function tick(drawn,fps) {
    if (drawn) count++;
    const now=performance.now();
    if (now-started<1100) return;
    const speed=Math.round(count*1000/(now-started));
    started=now;
    count=0;
    if (quality.value==='auto' && !reduced && speed<Math.min(22,fps*.8)) {
      reduced=true;
      resize();
    }
    output.textContent=speed+' fps'+(mode()==='light' ? ' · 경량' : '');
  }
  quality.onchange=()=>{ reduced=false; reset(); resize(); };
  return {mode,tick,reset};
}
