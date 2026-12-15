import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile,writeFile,mkdir } from 'node:fs/promises';
import { join,resolve } from 'node:path';
import { compileFilm } from '../../src/direction/compile.js';
import { withCapture } from '../../src/export/capture.mjs';
import { hashFile,prepareExport } from '../../src/export/job.mjs';
import { ffmpegPath } from '../../src/export/media-tools.mjs';
import { verifyArtifact } from '../../src/export/verify.mjs';

const proof=resolve('evidence/products'),out=resolve('dist/products');
await mkdir(out,{recursive:true});
const data=async path=>JSON.parse(await readFile(path,'utf8'));
const report=await data(join(proof,'results.json'));
const ffmpeg=(args,input)=>execFileSync(ffmpegPath(),['-loglevel','error','-nostdin',...args,'pipe:1'],
  {input,maxBuffer:16*1024*1024,windowsHide:true});
const w=216,h=384,stride=3*w,bytes=stride*h;
const scale='scale='+w+':'+h+':flags=area';
const raw=['-pix_fmt','rgb24','-f','rawvideo'];
const grid=Buffer.alloc(25*bytes),comparisons=[];
for (const [row,{id,file,sha256}] of report.movies.entries()) {
  const movie=join(proof,file);
  assert.equal(await hashFile(movie),sha256);
  const p=await data('fixtures/projects/'+(id==='macbook'?'mac-vertical':id)+'.json');
  const film=compileFilm(p),action=film.cuts.find(c=>c.id==='action');
  const stream=await verifyArtifact(movie,film.profile,'mp4');
  assert.ok(stream.ok,JSON.stringify(stream.issues));
  const at=u=>Math.round(action.startFrame+u*(action.endFrame-action.startFrame-1));
  const indices=[0,at(.15),at(.5),at(.68),299];
  const filter=indices.map(i=>'eq(n,'+i+')').join('+');
  const images=ffmpeg(['-i',movie,'-vf',"select='"+filter+"',"+scale,'-fps_mode','passthrough',...raw]);
  assert.equal(images.length,5*bytes);
  const job=await prepareExport(p,out,['mp4']);
  try {
    await withCapture(job,async get=>{
      for (const [col,index] of indices.entries()) {
        const next=await get(index,{png:true});
        const target=ffmpeg(['-i','pipe:0','-vf',scale,...raw],next.bytes);
        assert.equal(target.length,bytes);
        const frame=images.subarray(col*bytes,(col+1)*bytes);
        let delta=0;
        for (let j=0;j<bytes;j++) delta+=Math.abs(frame[j]-target[j]);
        const mae=Number((delta/bytes).toFixed(4));
        assert.ok(mae<5,id+' '+index+' MAE '+mae);
        comparisons.push({id,index,mae});
        for (let y=0;y<h;y++) frame.copy(grid,((row*h+y)*5+col)*stride,y*stride,(y+1)*stride);
      }
    });
    console.log('PASS',id,indices,comparisons.slice(-5).map(c=>c.mae));
  } finally { await job.close(); }
}
const file='decoded.jpg';
await writeFile(join(out,file),ffmpeg([...raw,'-s',w*5+'x'+h*5,'-i','pipe:0','-frames:v','1','-f','image2pipe','-c:v','mjpeg','-q:v','2'],grid));
await writeFile(join(out,'decoded.json'),JSON.stringify({
  file,sha256:await hashFile(join(out,file)),width:w,height:h,comparisons,
},null,2)+'\n');
