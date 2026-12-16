// Edge-connected matte. Interpolate the two margins of each scanline to
// handle studio gradients. Only connected background can erase opaque pixels.
export function detectSubject({data,width:w,height:h},tolerance=62) {
  const n=w*h;
  if(w<8||h<8||data.length!==n*4) return {ok:false};
  const marks=new Uint8Array(n), queue=new Int32Array(n);
  const margins=new Float32Array(h*6);
  const band=Math.max(1,Math.floor(w*.025));
  let transparent=0,matches=0;
  for(let y=0;y<h;y++) {
    for(let side=0;side<2;side++) {
      const m=y*6+side*3;
      for(let x=0;x<band;x++) {
        const i=(y*w+(side?w-1-x:x))*4;
        for(let c=0;c<3;c++) margins[m+c]+=data[i+c]/band;
        if (data[i+3]<48) transparent++;
      }
    }
    const m=y*6;
    if(Math.hypot(...[0,1,2].map(c=>margins[m+c]-margins[m+3+c]))<80) matches++;
  }
  const alpha=transparent>h*band*.4;
  if(!alpha && matches<h*.4) return {ok:false};
  let a=0,b=0;
  function visit(p) {
    if(marks[p]) return;
    const i=p*4;
    let bg=data[i+3]<28;
    if(!alpha && !bg) {
      const y=Math.floor(p/w),t=(p-y*w)/(w-1),m=y*6;
      let d=0;
      for(let c=0;c<3;c++){
        const delta=data[i+c]-(margins[m+c]*(1-t)+margins[m+3+c]*t);
        d+=delta*delta;
      }
      bg=d<=tolerance*tolerance;
      // Avoid flooding through a distinct edge into a similarly colored subject.
      if(bg && d>4 && p>=w && p<n-w && p%w && p%w!==w-1) {
        let contrast=0;
        for(let c=0;c<3;c++) {
          const dx=data[i+c-4]-data[i+c+4], dy=data[i+c-w*4]-data[i+c+w*4];
          contrast+=dx*dx+dy*dy;
        }
        if(contrast>tolerance*tolerance*.25) bg=false;
      }
    }
    marks[p]=bg?1:2;
    if(bg) queue[b++]=p;
  }
  const around=(p,fn)=>{
    if(p>=w) fn(p-w);
    if(p<n-w) fn(p+w);
    if(p%w) fn(p-1);
    if(p%w!==w-1) fn(p+1);
  };
  for(let x=0;x<w;x++){visit(x);visit(n-w+x);}
  for(let y=0;y<h;y++){visit(y*w);visit(y*w+w-1);}
  while(a<b) around(queue[a++],visit);
  if(b<n*.035 || b>n*.985) return {ok:false};

  let best=null,second=null;
  function join(p){
    if(marks[p]===1||marks[p]===3) return;
    marks[p]=3;
    queue[b++]=p;
  }
  for(let start=0;start<n;start++) {
    if(marks[start]===1||marks[start]===3) continue;
    a=b=0;
    join(start);
    let x0=w,x1=0,y0=h,y1=0;
    while(a<b) {
      const p=queue[a++],x=p%w,y=Math.floor(p/w);
      x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
      around(p,join);
    }
    const center=Math.hypot((x0+x1)/w-1,(y0+y1)/h-1);
    const score=b/(1+center);
    const component={score,count:b,x0,x1,y0,y1,start};
    if(!best||best.score<score){second=best;best=component;}
    else if(!second||second.score<score) second=component;
  }
  if(!best || best.count<n*.015) return {ok:false};
  // Eliminate detached type and specks left by an edge gradient.
  a=b=0;
  function keep(p) {
    if(marks[p]!==3) return;
    marks[p]=4;
    queue[b++]=p;
  }
  keep(best.start);
  // A matched pair such as shoes should retain both silhouettes.
  if(second && second.count>best.count*.5 && second.count<best.count*2) {
    const w0=best.x1-best.x0,h0=best.y1-best.y0;
    const width=second.x1-second.x0,height=second.y1-second.y0;
    if(Math.abs(height-h0)<.23*h0 && Math.abs(width-w0)<.35*w0 &&
       Math.abs(second.y0-best.y0)<.23*h0 && Math.abs(second.x0-best.x0)>.65*w0) {
      keep(second.start);
      best.count+=second.count;
      for(const key of ['x0','y0']) best[key]=Math.min(best[key],second[key]);
      for(const key of ['x1','y1']) best[key]=Math.max(best[key],second[key]);
    }
  }
  while(a<b) around(queue[a++],keep);
  for(let i=0;i<n;i++) if(marks[i]===3) marks[i]=1;
  const {x0,x1,y0,y1}=best;
  const box={x:x0,y:y0,width:x1-x0+1,height:y1-y0+1};
  if(box.width<8 || box.height<8) return {ok:false};
  const stripes=Array(10).fill(0);
  for(let y=y0;y<=y1;y++) {
    let span=0;
    for(let x=x0;x<=x1;x++) if(marks[y*w+x]!==1) span++;
    stripes[Math.floor((y-y0)*10/box.height)]+=span*10/(box.width*box.height);
  }
  const occupancy=best.count/(box.width*box.height);
  if(occupancy<.15) return {ok:false};
  return {ok:true,box,marks,ratio:box.width/box.height,occupancy,stripes,alpha};
}

export function removeBackground({data,width:w,height:h},found) {
  const out=data.slice();
  if(!found.ok) return out;
  const {x,y,width,height}=found.box;
  const bg=p=>found.marks[p]===1;
  for(let row=0;row<h;row++) for(let col=0;col<w;col++){
    const p=row*w+col,i=p*4+3;
    if(bg(p)||col<x||col>=x+width||row<y||row>=y+height) out[i]=0;
    else if(!found.alpha) {
      const edges=Number(bg(p-w))+Number(bg(p+w))+Number(bg(p-1))+Number(bg(p+1));
      if(edges) out[i]*=1-.14*edges;
    }
  }
  return out;
}
