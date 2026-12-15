import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir,stat} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {compileFilm} from '../../src/direction/compile.js';
import {verifyArtifact} from '../../src/export/verify.mjs';
import {hashFile} from '../../src/export/job.mjs';
import {reviewTemplates,movieJobs} from './catalog-projects.mjs';
import {out,renderCatalog} from './catalog-media.mjs';
import {photograph} from './catalog-photos.mjs';
import {ffmpeg,raw,compareImages,checkSound} from './movie-comparison.mjs';

export {reviewTemplates};
const read=async path=>JSON.parse(await readFile(path,'utf8'));
const checked=resolve('evidence/products/ten');
const fileInfo=async file=>({file,sha256:await hashFile(join(out,file))});
async function sheet(file,images,w,h,grid) {
  const buffer=ffmpeg([...raw,'-s',w+'x'+h,'-i','pipe:0','-vf','tile='+grid,
    '-frames:v','1','-c:v','mjpeg','-f','image2pipe','-q:v','2'],Buffer.concat(images));
  await writeFile(join(out,file),buffer);
  return fileInfo(file);
}
async function collages(photos,projects) {
  const rows=[],edits=[];
  const decode=(file,scale)=>ffmpeg(['-i',join(out,file),'-vf',scale,...raw]);
  for (const p of projects) {
    const {id}=p.product;
    for (const q of photos.filter(q=>q.id===id)) {
      rows.push(decode(q.file,'scale=352:352:force_original_aspect_ratio=decrease:flags=area,pad=352:352:(ow-iw)/2:(oh-ih)/2:color=0x111214'));
    }
    edits.push(decode('edit-'+id+'.jpg','scale=336:298:flags=area'));
  }
  return [
    await sheet('ratios-1.jpg',rows.slice(0,20),352,352,'4x5'),
    await sheet('ratios-2.jpg',rows.slice(20),352,352,'4x5'),
    await sheet('edits.jpg',edits,336,298,'2x5'),
  ];
}

async function verify(archived=false,reuse=false) {
  const root=archived?checked:out;
  const old=archived?await read(join(root,'report.json')):null;
  const report=reuse?await read(join(out,'photos.json')):await photograph();
  const {sheets,photos}=report;
  const projects=reviewTemplates();
  assert.equal(photos.length,40);
  assert.equal(projects.length,10);
  sheets.push(...await collages(photos,projects));
  const movies=[],frames=[],examples=[];
  for (const {file,project} of movieJobs()) {
    const path=join(root,file);
    const id=project.product.id;
    const info=archived?old.movies.find(row=>row.file===file):await read(path+'.json');
    if (!archived) assert.deepEqual(info.project,project);
    const sha256=await hashFile(path);
    assert.equal(sha256,info.sha256);
    const film=compileFilm(project);
    assert.deepEqual(film.issues,[]);
    const v=await verifyArtifact(path,film.profile,'mp4');
    assert.ok(v.ok,JSON.stringify(v.issues));
    const cues=checkSound(path,film,project);
    const {comparisons,decoded,w,h}=await compareImages(path,project,film,out);
    if (w===216) frames.push(decoded);
    else sheets.push(await sheet('decoded-wide.jpg',[decoded],w,h,'3x3'));
    const example=file.replace('.mp4','.json');
    await writeFile(join(out,example),JSON.stringify(project,null,2)+'\n');
    examples.push(await fileInfo(example));
    movies.push({id,file,sha256,aspect:project.output.aspect,renderSeconds:info.renderSeconds,
      bytes:(await stat(path)).size,...v,cues,comparisons});
    console.log('PASS',file,v.frames,'frames',cues.length,'cues',comparisons.length,'comparisons');
  }
  for (let i=0;i<2;i++) sheets.push(await sheet('decoded-'+(i+1)+'.jpg',frames.slice(i*5,i*5+5),216,384,'6x5'));
  Object.assign(report,{projects,movies,examples});
  await writeFile(join(out,'report.json'),JSON.stringify(report,null,2)+'\n');
  return report;
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  await mkdir(out,{recursive:true});
  const flags=process.argv.slice(2);
  if (flags.includes('--stills')) await photograph();
  else {
    if (!flags.length) await renderCatalog();
    await verify(flags.includes('--checked-in'),flags.includes('--reuse-photos'));
  }
}
