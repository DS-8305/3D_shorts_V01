// Estimate a lip-colour well independently of its reflective shell. Work on
// a bounded grid so the same calculation can be used during interactive crops.
export function pigmentProfile({width,height,data}) {
  const step=Math.max(1,Math.ceil(Math.max(width,height)/360));
  const w=Math.ceil(width/step),h=Math.ceil(height/step),n=w*h;
  const at=i=>4*step*(i%w+Math.floor(i/w)*width);
  const mark=new Uint8Array(n),queue=new Int32Array(n);
  for(let i=0;i<n;i++){
    const j=at(i),r=data[j],g=data[j+1],b=data[j+2];
    if(data[j+3]>180 && r>72 && r-g>Math.max(32,.205*r) && r-b>9 && b>g-18) mark[i]=1;
  }
  // Break thin coloured reflections that can join two overlapping bottles.
  const core=mark.slice(),k=Math.max(1,Math.round(Math.min(w,h)*.007));
  for(let i=0;i<n;i++) {
    if(!core[i]) continue;
    if(i%w<k||i%w>=w-k||!core[i-k]||!core[i+k]||!core[i-w*k]||!core[i+w*k]) mark[i]=0;
  }
  const candidates=[];
  let end=0;
  function push(i) {
    if(mark[i]===1){mark[i]=2;queue[end++]=i;}
  }
  for(let seed=0;seed<n;seed++){
    if(mark[seed]!==1) continue;
    end=0;
    push(seed);
    let sx=0,sy=0,xx=0,xy=0,yy=0,rim=0;
    for(let k=0;k<end;k++){
      const i=queue[k],x=i%w,y=Math.floor(i/w);
      sx+=x;sy+=y;xx+=x*x;xy+=x*y;yy+=y*y;
      if(x===0||x===w-1||y===0||y===h-1) rim++;
      if(x) push(i-1);
      if(x<w-1) push(i+1);
      if(y) push(i-w);
      if(y<h-1) push(i+w);
    }
    if(end<Math.max(28,n*.0025)||end>n*.57||rim>Math.min(w,h)*.13) continue;
    // Principal axes of each colour region, also for tilted packaging.
    xx-=sx*sx/end; xy-=sx*sy/end; yy-=sy*sy/end;
    const diff=Math.hypot(xx-yy,2*xy);
    const length=Math.sqrt(6*(xx+yy+diff)/end);
    const breadth=Math.sqrt(6*Math.max(0,xx+yy-diff)/end);
    const aspect=length/breadth;
    if(breadth<3||aspect<2.25||aspect>10||length<Math.min(w,h)*.135||end<length*breadth*.57) continue;
    const bins=[[],[],[]];
    for(let k=0;k<end;k++){
      const j=at(queue[k]);
      for(let c=0;c<3;c++) bins[c].push(data[j+c]);
    }
    const color='#'+bins.map(channel=>channel.sort((a,b)=>a-b)[Math.floor(end/2)].toString(16).padStart(2,'0')).join('');
    const angle=.5*Math.atan2(2*xy,xx-yy);
    const a=Math.cos(angle),b=Math.sin(angle);
    // For a single tube, require a pale reflective surround on both sides of
    // the pigment. A long red stroke on its own is a poor shape cue.
    const encased=[-1,1].every(side=>{
      let neutral=0;
      for(let t=-4;t<=4;t++){
        for(const fraction of [.63,.78,.93]){
          const along=t*length*.085,across=side*fraction*breadth;
          const x=Math.round(sx/end+a*along-b*across),y=Math.round(sy/end+b*along+a*across);
          if(x<0||x>=w||y<0||y>=h) continue;
          const j=at(y*w+x),r=data[j],g=data[j+1],blue=data[j+2];
          if(data[j+3]>180 && Math.min(r,g,blue)>125 &&
              Math.max(r,g,blue)-Math.min(r,g,blue)<43) neutral++;
        }
      }
      return neutral>=10;
    });
    candidates.push({color,aspect,area:end/n,angle,encased});
  }
  if(!candidates.length) return null;
  candidates.sort((a,b)=>b.area-a.area);
  const best=candidates[0];
  const repeated=candidates.some((c,i)=>i>0 && c.area>best.area*.24);
  const single=best.encased && best.aspect>=3.35 && best.aspect<=7.6 && best.area>.035 && best.area<.36;
  return {...best,repeated,tube:single || (repeated && best.aspect>2.55 && best.area>.009)};
}
