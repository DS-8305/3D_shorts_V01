// Assign images in the user's order, on cut boundaries where possible.
// Shorter edits can fit multiple photos inside a cut. The end card uses the cover.
export function planPhotos(cuts,story,tint=false) {
  const count=story.items.length,body=cuts.slice(0,-1),hero=cuts.at(-1);
  const slots=body.length===6?[[0],[0,4],[0,2,4],[0,1,4,5],[0,1,2,4,5],[0,1,2,3,4,5]][count-1]:null;
  if(tint && slots && !story.photosOnly && count===2) slots[1]=2;
  const spans=[];
  for (let i=0;i<count;i++){
    const part=slots?.[i]??Math.floor(i*body.length/count);
    (spans[part]??=[]).push(i);
  }
  const photos=[];
  for(const [part,cut] of body.entries()){
    const indices=spans[part];
    if (!indices) continue;
    const length=cut.endFrame-cut.startFrame;
    const offset=i=>cut.startFrame+Math.round(i*length/indices.length);
    indices.forEach((index,i)=>{
      const startFrame=offset(i);
      const endFrame=offset(i+1);
      photos.push({index,startFrame,endFrame,part});
    });
    cut.label='사진 '+(indices[0]+1);
  }
  if(story.photosOnly){
    for(let i=0;i<photos.length;i++) photos[i].endFrame=photos[i+1]?.startFrame??hero.startFrame;
    for(const cut of body){
      const current=photos.find(s=>s.startFrame<=cut.startFrame && s.endFrame>cut.startFrame);
      cut.label='사진 '+(current.index+1);
    }
  } else if(count>=body.length){
    // Keep a full view of the moving model between dense photo sequences.
    for (const shot of photos) {
      if(body[shot.part].id==='action'||body[shot.part].id==='orbit'){
        shot.endFrame=shot.startFrame+Math.round((shot.endFrame-shot.startFrame)*.55);
      }
    }
  }
  photos.push({index:0,startFrame:hero.startFrame,endFrame:hero.endFrame,part:cuts.length-1,cover:true});
  return photos;
}
