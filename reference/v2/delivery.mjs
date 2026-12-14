// One 4K source, two HD encodes. Both inherit the exact same audio track.
// Run after a 3840-wide render. No time interpolation, retiming or duplicated frames.
import {spawnSync} from 'node:child_process';
import {dirname,join} from 'node:path';
import assert from 'node:assert/strict';
import {FPS,FRAMES,DURATION} from './src/timeline.js';

const tool=process.env.FFMPEG_PATH||'ffmpeg';
const probe=process.env.FFPROBE_PATH||join(dirname(tool),process.platform==='win32'?'ffprobe.exe':'ffprobe');
const name=(h,fps)=>'MacBook-M6-Pro-V2-'+h+'p'+fps+'.mp4';
const master=name(2160,FPS);
function run(exe,args,pipe=false){
 const result=spawnSync(exe,args,{windowsHide:true,encoding:'utf8',stdio:pipe?'pipe':'inherit',maxBuffer:8388608});
 if(result.error)throw result.error;
 if(result.status!==0)throw new Error(exe+' failed. '+(result.stderr||''));
 return result;
}
function verify(file,height,rate){
 const info=JSON.parse(run(probe,['-v','error','-show_entries',
    'stream=codec_type,codec_name,width,height,nb_frames,duration,sample_rate,channels,avg_frame_rate,color_space','-of','json',file],true).stdout);
 const video=info.streams.find(v=>v.codec_type==='video'),audio=info.streams.find(v=>v.codec_type==='audio');
 assert.equal(video.width,height*16/9);
 assert.equal(video.height,height);
 assert.equal(video.color_space,'bt709');
 assert.equal(video.avg_frame_rate,rate+'/1');
 assert.equal(+video.nb_frames,FRAMES*rate/FPS);
 assert.equal(+audio.sample_rate,48000);
 assert.equal(audio.channels,2);
 for(const stream of [video,audio])assert.ok(Math.abs(Number(stream.duration)-DURATION)<.001);
 const pts=run(probe,['-v','error','-select_streams','v:0','-show_entries','packet=pts_time','-of','csv=p=0',file],true)
   .stdout.trim().split(/\r?\n/).map(Number).sort((a,b)=>a-b);
 assert.equal(pts.length,+video.nb_frames);
 pts.forEach((time,i)=>assert.ok(Math.abs(time-i/rate)<.000002,'unexpected presentation timestamp '+i));
 console.log('Verified',file,video.width+' x '+height,rate+' fps,',pts.length,'frames,',audio.channels,'audio channels');
}
const common=['-hide_banner','-loglevel','error','-y'];
verify(master,2160,FPS);
if(!process.argv.includes('--verify')){
 const out=(stream,rate)=>['-map',stream,'-map','0:a:0','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
   '-c:v','libx264','-preset','fast','-threads','4','-crf','15','-pix_fmt','yuv420p','-fps_mode','passthrough',
   '-c:a','copy','-movflags','+faststart',name(1080,rate)];
 run(tool,[...common,'-i',master,'-filter_complex','[0:v]scale=1920:1080:flags=lanczos,format=yuv420p,split=2[fast][second];[second]framestep=2[base]',
    ...out('[fast]',FPS),...out('[base]',FPS/2)]);
 run(tool,[...common,'-ss','16.25','-i',master,'-vf',
   'scale=1440:810:flags=lanczos:in_color_matrix=bt709:out_color_matrix=bt601','-frames:v','1','-q:v','2','MacBook-M6-Pro-V2-Preview.jpg']);
}
verify(name(1080,FPS),1080,FPS);
verify(name(1080,FPS/2),1080,FPS/2);
