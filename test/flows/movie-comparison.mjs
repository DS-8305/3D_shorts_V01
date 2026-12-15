import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {soundEvents} from '../../src/audio/events.js';
import {composeStems} from '../../src/audio/mix.js';
import {withCapture} from '../../src/export/capture.mjs';
import {ffmpegPath} from '../../src/export/media-tools.mjs';
import {prepareExport} from '../../src/export/job.mjs';

export const ffmpeg=(args,input)=>execFileSync(ffmpegPath(),['-nostdin','-loglevel','error',...args,'pipe:1'],
  {input,windowsHide:true,maxBuffer:32*1024*1024});
export const raw=['-pix_fmt','rgb24','-f','rawvideo'];

export function checkSound(path,film,project) {
  const audio=ffmpeg(['-i',path,'-map','0:a:0','-f','f32le','-ac','2','-ar','48000']);
  const pcm=new Float32Array(audio.buffer,audio.byteOffset,audio.length/4);
  const stems=composeStems(film,project.audio.track);
  assert.ok(pcm.length>=stems.effects.length);
  const fx=soundEvents(film).filter(e=>!['cut','title'].includes(e.type));
  const expected={
    can:['turn'],macbook:['open','hinge','boot','key'],cosmetic:['lift','lower'],perfume:['lift','lower'],
    phone:['flip','wake'],sneaker:['swish','land'],car:['ignition','glide'],
    watch:['wind','escapement',...(project.product.options.movement==='tick'?Array(4).fill('tick'):[])],
    smartwatch:['crown','pulseLight'],
    earbuds:['unseal','leftBud','rightBud',...(project.product.options.caseMode==='return'?['dockRight','dockLeft','seal']:[])],
  };
  assert.deepEqual(fx.map(e=>e.type).sort(),expected[project.product.id].sort());
  // Subtract the known music stem, then check both channels around each cue.
  return fx.map(({type,frame,sample})=>{
    let signal=0,residual=0,cross=0;
    // Slow sweeps fade in over 245–340 ms. Include the rise without
    // shifting its onset. Short transients keep their original window.
    const windowMs=['turn','flip','swish','glide'].includes(type)?300:100;
    for (let i=2*sample;i<2*(sample+48*windowMs);i++) {
      const x=stems.effects[i],y=pcm[i]-project.audio.musicGain*stems.music[i];
      signal+=x*x;
      residual+=y*y;
      cross+=x*y;
    }
    const correlation=Number((cross/Math.sqrt(signal*residual)).toFixed(5));
    assert.ok(correlation>.65,type+' '+frame+' audio correlation '+correlation);
    return {type,frame,windowMs,correlation};
  });
}

function indicesFor(film) {
  const at=(c,u)=>c.startFrame+Math.round((c.endFrame-c.startFrame-1)*u);
  const action=film.cuts.find(c=>c.id==='action');
  return film.profile.duration>=15
    ? [0,...film.cuts.flatMap(c=>film.profile.duration===15 && c===action?[.16,.5,.92].map(u=>at(c,u)):[at(c,.5)]),film.profile.frameCount-1]
    : [0,...[.16,.375,.54,.78].map(u=>at(action,u)),film.profile.frameCount-1];
}

export async function compareImages(path,project,film,out) {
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
