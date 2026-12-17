const el=id=>document.getElementById('touch'+id);

// Store brush paths in normalized coordinates until apply. Replaying strokes
// against the original pixels avoids repeatedly recompressing the photograph.
export function brushMask(g,source,strokes) {
  if(!strokes?.length) return;
  const {width,height}=g.canvas;
  const mask=document.createElement('canvas');
  mask.width=width;mask.height=height;
  const ctx=mask.getContext('2d');
  ctx.drawImage(g.canvas,0,0);
  ctx.lineCap=ctx.lineJoin='round';
  for(const {points,size,restore} of strokes){
    ctx.globalCompositeOperation=restore?'source-over':'destination-out';
    ctx.lineWidth=size;
    ctx.beginPath();
    for(const [x,y] of points) ctx.lineTo(x*width,y*height);
    if(points.length===1) ctx.lineTo(points[0][0]*width+.01,points[0][1]*height);
    ctx.stroke();
  }
  g.clearRect(0,0,width,height);
  g.drawImage(source,0,0);
  g.globalCompositeOperation='destination-in';
  g.drawImage(mask,0,0);
  g.globalCompositeOperation='source-over';
}

export function bindRetouch(commit) {
  const dialog=el('Dialog'),canvas=el('Canvas'),g=canvas.getContext('2d');
  const slider=el('Size');
  let source,base,strokes,stroke,restore;
  function tool(value){
    restore=value;
    el('Erase').setAttribute('aria-pressed',String(!value));
    el('Restore').setAttribute('aria-pressed',String(value));
  }
  function draw(){
    const {width,height}=canvas;
    g.clearRect(0,0,width,height);
    g.drawImage(base,0,0);
    brushMask(g,source,strokes);
    g.globalCompositeOperation='destination-over';
    g.globalAlpha=.23;
    g.drawImage(source,0,0);
    g.globalAlpha=1;
    g.globalCompositeOperation='source-over';
    el('Undo').disabled=!strokes.length;
  }
  function point(e){
    const box=canvas.getBoundingClientRect();
    return [(e.clientX-box.left)/box.width,(e.clientY-box.top)/box.height];
  }
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0) return;
    canvas.setPointerCapture(e.pointerId);
    const size=slider.valueAsNumber*canvas.width/canvas.getBoundingClientRect().width;
    stroke={points:[point(e)],size,restore};
    strokes.push(stroke);
    draw();
  };
  canvas.onpointermove=e=>{
    if(stroke && canvas.hasPointerCapture(e.pointerId)){
      stroke.points.push(point(e));
      draw();
    }
  };
  canvas.onlostpointercapture=()=>{stroke=null;};
  el('Erase').onclick=()=>tool(false);
  el('Restore').onclick=()=>tool(true);
  el('Undo').onclick=()=>{strokes.pop();draw();};
  el('Close').onclick=()=>dialog.close();
  el('Apply').onclick=()=>{dialog.close();commit(strokes);};
  dialog.onclose=()=>{source=base=strokes=stroke=null;canvas.width=canvas.height=1;};
  return (original,masked,edits=[])=>{
    source=original;
    base=masked;
    strokes=edits.slice();
    canvas.width=source.width;canvas.height=source.height;
    tool(false);
    draw();
    dialog.showModal();
  };
}
