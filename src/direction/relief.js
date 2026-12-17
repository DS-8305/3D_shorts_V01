import { applyKeys } from './overrides.js';
import { planTitles } from './titles.js';
import { sampleCamera } from './camera.js';

// Minimum duration, weight, label and two [yaw, elevation, zoom] poses.
// Keep relief shots near the photograph. Only a predicted volume gets a full turn.
const shots=[
  ['intro',5,1.2,'첫인상',[0,0,.90],[-11,3,1]],
  ['detail',15,1.1,'표면',[-9,7,1.54],[6,1,1.83]],
  ['parts',20,1.4,'윤곽',[15,3,1.18],[-5,6,.97]],
  ['action',5,1.6,'입체감',[-18,3,1],[17,6,1.02]],
  ['feature',20,1.2,'디테일',[10,4,1.96],[-7,0,1.53]],
  ['brand',30,1,'중앙 접사',[-6,0,1.58],[5,3,1.28]],
  ['orbit',10,1.5,'질감',[14,6,1.12],[-12,0,.96]],
  ['hero',5,1.45,'마무리',[-7,1,.95],[0,0,1]],
];

export function reliefFilm(project,profile,look) {
  const {duration,frameCount,fps}=profile;
  const solid=!!project.story?.relief?.solid;
  const schedule=shots.filter(([,min])=>duration>=min).map(s=>solid && s[0]==='action'
    ? ['action',5,5.4,'AI 360° 회전',[0,0,1],[360,0,1]] : s);
  const total=schedule.reduce((sum,s)=>sum+s[2],0);
  const body=frameCount-Math.ceil(fps*1.25);
  let cursor=0,time=0;
  const cuts=schedule.map(([id,,weight,label,a,b])=>{
    const startFrame=cursor;
    time+=weight;
    const endFrame=cursor=id==='hero'?frameCount:Math.round(body*time/total);
    const pose=([yaw,el,zoom],frame)=>({frame,yaw,el,zoom,focus:[0,0,0],panX:0,panY:0,
      fov:30,dist:10,focusOffset:0,roll:0,aperture:0});
    // Shortest-arc camera interpolation needs explicit quarter turns.
    const keys=solid && id==='action'
      ? [0,1,2,3,4].map(i=>({...pose([90*i,0,1],startFrame+Math.round((endFrame-1-startFrame)*i/4)),easing:'linear'}))
      : [pose(a,startFrame),pose(b,endFrame-1)];
    const detail=['detail','feature','brand'].includes(id);
    return {id,label,startFrame,endFrame,target:{label,yaw:0,el:0},detail,
      action:'still',move:detail?'macro':id==='hero'?'zoom':'orbit',keys,automatic:keys,locked:false};
  });
  const issues=[];
  applyKeys(cuts,project.direction.overrides,issues);
  for(const c of cuts) delete c.automatic;
  const titles=planTitles(project.brand,cuts,profile);
  const events=cuts.map(c=>({type:'cut',frame:c.startFrame,cutId:c.id}));
  events.push({type:'title',frame:titles[0].startFrame,cutId:'hero'});
  return {profile,look,seed:project.seed,product:{relief:true},photosOnly:true,cuts,titles,events,issues,heroFrame:frameCount-1};
}

export function sampleRelief(film,frame) {
  const {cuts,profile,titles:[cue]}=film;
  const part=cuts.findIndex(c=>frame<c.endFrame),cut=cuts[part];
  const phase=Math.min(1,(frame-cut.startFrame)/(cut.endFrame-cut.startFrame-1));
  const key=sampleCamera(cut.keys,frame,cut);
  const t=Math.min(1,Math.max(0,(frame-cue.startFrame)/(cue.readFrame-cue.startFrame)));
  return {...key,baseFov:key.fov,phase,part,name:cut.id,frame,t:frame/profile.fps,title:t*t*(3-2*t)};
}
