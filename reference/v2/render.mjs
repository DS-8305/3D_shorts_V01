import {chromium} from 'playwright-core';
import {writeFile,mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {once} from 'node:events';
import {spawn} from 'node:child_process';
import {compose} from './src/sound.js';
import {FPS,DURATION,FRAMES} from './src/timeline.js';
const args=process.argv.slice(2), movie=args[0]==='--movie';
const width=Number(process.env.WIDTH)||(movie?1920:960),height=Math.round(width*9/16);
if(!Number.isInteger(width)||width%32!==0||width<64||width>7680)throw new Error('WIDTH must be a multiple of 32 (64–7680).');
const browser=await chromium.launch({headless:true,channel:process.env.BROWSER||'chrome'});
let encoder;
try{
 const p=await browser.newPage({viewport:{width,height},offline:true});
 const errors=[];
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text());if(m.type()!=='debug')console.log(m.type(),m.text().slice(0,1000))});
 p.on('pageerror',error=>errors.push(error.message));
 p.on('request',r=>{if(/^https?:/i.test(r.url()))errors.push(r.url())});
 await mkdir('checks',{recursive:true});
 await p.goto(pathToFileURL(resolve('MacBook-M6-Pro-V2.html')).href+'?capture=1');
 const frame=async t=>{
   const url=await p.evaluate(n=>window.drawFrame(n),t);
   if(errors.length)throw new Error(errors.join('\n'));
   return Buffer.from(url.slice(url.indexOf(',')+1),'base64');
 };
 if(movie){
   const file='MacBook-M6-Pro-V2-'+height+'p'+FPS+'.mp4';
   const samples=compose(48000,DURATION);
   await writeFile('checks/sound.f32',Buffer.from(samples.buffer));
   encoder=spawn(process.env.FFMPEG_PATH||'ffmpeg',[
     '-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',String(FPS),'-vcodec','mjpeg','-i','pipe:0',
     '-f','f32le','-ar','48000','-ac','2','-i','checks/sound.f32',
     '-vf','scale=in_range=full:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,format=yuv420p',
     '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
     '-c:v','libx264','-preset','fast','-crf','15','-threads','6',
     '-c:a','aac','-b:a','192k','-movflags','+faststart',file],
    {windowsHide:true,stdio:['pipe','inherit','inherit']});
   let failed;encoder.stdin.on('error',err=>{failed=err});
   const done=once(encoder,'close').catch(err=>{failed=err;return [-1]});
   const began=Date.now();
   for(let n=0;n<FRAMES;n++){
      const jpeg=await frame(n/FPS);
      if(failed)throw failed;
      if(!encoder.stdin.write(jpeg))await once(encoder.stdin,'drain');
      if(n%FPS===0)console.log(n+'/'+FRAMES,((Date.now()-began)/1000).toFixed(1)+'s');
   }
   encoder.stdin.end();
   const [status]=await done;
   if(status!==0)throw failed||new Error('FFmpeg error '+status);
   console.log('Finished',file);
 }else{
   for(const t of args.length?args:[0,1.5,2.38,3.25,4.5,5.5,6.5,7.6,8.3,9.5,10.35,11.75,12.5,13.04,13.95,14.5,15.9,17.5,18.5,19.5,20.5]){
      if(!Number.isFinite(+t))throw new Error('Enter seconds, or use --movie');
      await writeFile('checks/s'+t+'.jpg',await frame(Number(t)));
   }
 }
}finally{
 if(encoder?.exitCode===null)encoder.kill();
 await browser.close();
}
