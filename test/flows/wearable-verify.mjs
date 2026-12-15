import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {stat,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {compileFilm} from '../../src/direction/compile.js';
import {soundEvents} from '../../src/audio/events.js';
import {composeStems} from '../../src/audio/mix.js';
import {withCapture} from '../../src/export/capture.mjs';
import {verifyArtifact} from '../../src/export/verify.mjs';
import {ffmpegPath} from '../../src/export/media-tools.mjs';
import {prepareExport,hashFile} from '../../src/export/job.mjs';
import {out,projects} from './wearable-media.mjs';

const ffmpeg=(args,input)=>execFileSync(ffmpegPath(),['-nostdin','-loglevel','error',...args,'pipe:1'],
  {input,windowsHide:true,maxBuffer:32*1024*1024});
const raw=['-pix_fmt','rgb24','-f','rawvideo'];

function checkSound(path,film,project) {
  const audio=ffmpeg(['-i',path,'-map','0:a:0','-f','f32le','-ac','2','-ar','48000']);
  const pcm=new Float32Array(audio.buffer,audio.byteOffset,audio.length/4);
  const stems=composeStems(film,project.audio.track);
  assert.ok(pcm.length>=stems.effects.length);
  const fx=soundEvents(film).filter(e=>!['cut','title'].includes(e.type));
  const expected={
    watch:['wind','escapement',...(project.product.options.movement==='tick'?Array(4).fill('tick'):[])],
    smartwatch:['crown','pulseLight'],
    earbuds:['unseal','leftBud','rightBud',...(project.product.options.caseMode==='return'?['dockRight','dockLeft','seal']:[])],
  };
  assert.deepEqual(fx.map(e=>e.type).sort(),expected[project.product.id].sort());
  // Subtract the known music stem, then check both channels around each cue.
  return fx.map(({type,frame,sample})=>{
    let signal=0,residual=0,cross=0;
    for (let i=2*sample;i<2*(sample+4800);i++) {
      const x=stems.effects[i],y=pcm[i]-project.audio.musicGain*stems.music[i];
      signal+=x*x;
      residual+=y*y;
      cross+=x*y;
    }
    const correlation=Number((cross/Math.sqrt(signal*residual)).toFixed(5));
    assert.ok(correlation>.65,type+' '+frame+' audio correlation '+correlation);
    return {type,frame,correlation};
  });
}

function indicesFor(film) {
  const at=(c,u)=>c.startFrame+Math.round((c.endFrame-c.startFrame-1)*u);
  const action=film.cuts.find(c=>c.id==='action');
  return film.profile.duration===20
    ? [0,...film.cuts.map(c=>at(c,.5)),film.profile.frameCount-1]
    : [0,...[.16,.375,.54,.78].map(u=>at(action,u)),film.profile.frameCount-1];
}

async function compareImages(path,project,film) {
  const indices=indicesFor(film),w=project.output.aspect==='16:9'?384:216,h=w===384?216:384;
  const select=indices.map(i=>'eq(n,'+i+')').join('+');
  const scale='scale='+w+':'+h+':flags=area';
  const decoded=ffmpeg(['-i',path,'-vf',"select='"+select+"',"+scale,'-fps_mode','passthrough',...raw]);
  const length=w*h*3,comparisons=[];
  assert.equal(decoded.length,length*indices.length);
  const job=await prepareExport(project,out,['mp4']);
  try {
    await withCapture(job,async get=>{
      for (const [j,index] of indices.entries()) {
        const png=(await get(index,{png:true})).bytes;
        const ref=ffmpeg(['-i','pipe:0','-vf',scale,...raw],png);
        assert.equal(ref.length,length);
        let total=0;
        for (let i=0;i<length;i++) total+=Math.abs(decoded[j*length+i]-ref[i]);
        const mae=Number((total/length).toFixed(4));
        assert.ok(mae<5,path+' '+index+' MAE '+mae);
        comparisons.push({index,mae});
      }
    });
  } finally {await job.close();}
  return {comparisons,decoded,w,h};
}

export async function verifyWearables(folder) {
  const movies=[],images=[],sheets=new Map();
  for (const {project,file} of await projects()) {
    const path=join(folder,file);
    const id=project.product.id,aspect=project.output.aspect;
    const film=compileFilm(project);
    assert.deepEqual(film.issues,[]);
    const v=await verifyArtifact(path,film.profile,'mp4');
    assert.ok(v.ok,JSON.stringify(v.issues));
    const cues=checkSound(path,film,project);
    const {comparisons,decoded,w,h}=await compareImages(path,project,film);
    const group=v.fps===120?'watch-20s':aspect==='9:16'?'vertical':'horizontal';
    if (!sheets.has(group)) sheets.set(group,{w,h,parts:[]});
    sheets.get(group).parts.push(decoded);
    movies.push({id,aspect,file,sha256:await hashFile(path),bytes:(await stat(path)).size,
      options:project.product.options,...v,cues,comparisons});
    console.log('PASS',file,v.frames,'frames',cues.length,'cues',comparisons.length,'RGB comparisons');
  }
  for (const [name,{w,h,parts}] of sheets) {
    const grid=name==='vertical'?'6x3':name==='horizontal'?'3x6':'3x3';
    const jpg=ffmpeg([...raw,'-s',w+'x'+h,'-i','pipe:0','-vf','tile='+grid,
      '-frames:v','1','-c:v','mjpeg','-f','image2pipe','-q:v','2'],Buffer.concat(parts));
    const file='decoded-'+name+'.jpg';
    await writeFile(join(out,file),jpg);
    images.push({file,sha256:await hashFile(join(out,file))});
  }
  return {movies,images};
}
