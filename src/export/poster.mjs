import { compileFilm } from '../direction/compile.js';
import { timeAt } from '../project/clock.js';
import { withCapture } from './capture.mjs';
import { cuts,names } from '../products/macbook/reference.js';

export function choosePoster(film,choice={}) {
  if (typeof choice==='number') choice={frame:choice};
  if (!choice || typeof choice!=='object' || Array.isArray(choice)) throw new TypeError('포스터 설정을 확인하세요.');
  const {frame=film.heroFrame,title='auto',guides=false}=choice;
  timeAt(frame,film.profile);
  if (!['auto','on','off'].includes(title) || typeof guides!=='boolean') {
    throw new TypeError('제목과 안전선 설정을 확인하세요.');
  }
  return {frame,title,guides,automatic:choice.frame===undefined};
}

export function savePoster(job,frameChoice,signal) {
  const {profile,project}=job;
  const film=project.direction.duration==='v2' ? referencePoster(profile) : compileFilm(project);
  const choice=choosePoster(film,frameChoice);
  const {frame,title,guides,automatic}=choice;
  const suffix=(automatic ? '' : '-f'+String(frame).padStart(4,'0'))
    +(title==='auto' ? '' : '-title-'+title)+(guides ? '-guides' : '');
  return withCapture(job,async get=>{
    const shot=await get(frame,{png:true,title,guides,automatic});
    if (shot.index!==frame || shot.bytes.readUInt32BE(16)!==profile.width || shot.bytes.readUInt32BE(20)!==profile.height) {
      throw new Error('포스터 프레임과 출력 크기를 확인하세요.');
    }
    return job.save('png',shot.bytes,{...choice,titleOpacity:shot.titleOpacity,width:shot.width,height:shot.height},suffix);
  },signal);
}

function referencePoster(profile) {
  const hero=names.indexOf('hero');
  return {profile,heroFrame:Math.floor((cuts[hero]+cuts[hero+1])*profile.fps/2)};
}
