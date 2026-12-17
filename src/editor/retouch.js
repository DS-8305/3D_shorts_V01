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
  for(const {points,size,restore,polygon} of strokes){
    if(polygon){
      // Replace the predicted mask with the user's outline. This also
      // recovers clear packaging the automatic segmentation omitted.
      ctx.globalCompositeOperation='copy';
      ctx.beginPath();
      for(const [x,y] of points) ctx.lineTo(x*width,y*height);
      ctx.closePath();
      ctx.fill();
      continue;
    }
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
  let source,base,strokes,stroke,restore,polygon;
  function finish(){
    if(!polygon) return true;
    if(polygon.length && polygon.length<3) return false;
    if(polygon.length) strokes.push({polygon:true,points:polygon});
    polygon=null;
    return true;
  }
  function tool(value){
    if(!finish()) return;
    restore=value;
    if(value==='outline') polygon=[];
    el('Outline').setAttribute('aria-pressed',String(!!polygon));
    el('Hint').textContent=polygon?'원하는 제품의 테두리를 따라 점을 3개 이상 찍으세요. 보정 적용을 누르면 그 안쪽만 원본에서 가져옵니다.':
      '흐리게 보이는 곳은 영상에서 제외됩니다. 원본이 남아 있는 부분을 드래그해 복원하세요.';
    slider.disabled=!!polygon;
    el('Erase').setAttribute('aria-pressed',String(!value));
    el('Restore').setAttribute('aria-pressed',String(value===true));
    draw();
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
    if(polygon?.length){
      g.save();
      const k=Math.max(1,width/560);
      g.lineWidth=1.7*k;
      g.strokeStyle='#c0f584';
      g.shadowColor='#101115';g.shadowBlur=3*k;
      g.beginPath();
      for(const [x,y] of polygon) g.lineTo(x*width,y*height);
      g.stroke();
      g.setLineDash([4*k,4*k]);
      g.closePath();g.stroke();
      g.fillStyle='#c0f584';
      for(const [x,y] of polygon){
        g.beginPath();g.arc(x*width,y*height,k*3,0,Math.PI*2);g.fill();
      }
      g.restore();
    }
    el('Undo').disabled=!strokes.length && !polygon?.length;
    el('Undo').textContent=polygon?.length?'한 점 취소':'한 획 취소';
    el('Erase').disabled=el('Restore').disabled=el('Apply').disabled=!!polygon?.length && polygon.length<3;
  }
  function point(e){
    const box=canvas.getBoundingClientRect();
    return [(e.clientX-box.left)/box.width,(e.clientY-box.top)/box.height];
  }
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0) return;
    if(polygon){
      polygon.push(point(e));
      draw();
      return;
    }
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
  el('Outline').onclick=()=>{if(!polygon) tool('outline');};
  el('Erase').onclick=()=>tool(false);
  el('Restore').onclick=()=>tool(true);
  el('Undo').onclick=()=>{(polygon?.length?polygon:strokes).pop();draw();};
  el('Close').onclick=()=>dialog.close();
  el('Apply').onclick=()=>{if(finish()){dialog.close();commit(strokes);}};
  dialog.onclose=()=>{source=base=strokes=stroke=polygon=null;canvas.width=canvas.height=1;};
  return (original,masked,edits=[])=>{
    source=original;
    base=masked;
    strokes=edits.slice();
    canvas.width=source.width;canvas.height=source.height;
    tool(false);
    dialog.showModal();
  };
}
