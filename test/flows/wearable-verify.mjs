import assert from 'node:assert/strict';
import {stat,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {compileFilm} from '../../src/direction/compile.js';
import {verifyArtifact} from '../../src/export/verify.mjs';
import {hashFile} from '../../src/export/job.mjs';
import {out,projects} from './wearable-media.mjs';

import {ffmpeg,raw,checkSound,compareImages} from './movie-comparison.mjs';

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
    const {comparisons,decoded,w,h}=await compareImages(path,project,film,out);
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
