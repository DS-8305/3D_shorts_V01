import { execFileSync } from 'node:child_process';
import { mkdir,mkdtemp,readFile,writeFile,lstat,realpath,utimes } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve,dirname,join } from 'node:path';
import { verifyLocal } from './verify-local.mjs';
import { readFileSync } from 'node:fs';
import { models, modelBytes } from './vision-models.mjs';
import { catalog } from '../src/products/catalog.js';

const version=JSON.parse(readFileSync('package.json','utf8')).version;
const legal={
  'notices/three.txt':'node_modules/three/LICENSE',
  'notices/esbuild.txt':'node_modules/esbuild/LICENSE.md',
  'notices/playwright.txt':'node_modules/playwright-core/LICENSE',
  'notices/playwright-notice.txt':'node_modules/playwright-core/NOTICE',
};
const files=new Set([
  'package.json','package-lock.json','Start-3D-Shorts.cmd','start-studio.bat','preview/3D_shorts_V01.html',
  'examples/turntable.json','evidence/photos/turntable.jpg',
  'docs/relief.md','examples/relief.json','evidence/photos/relief.jpg',
  'tools/reconstruct.mjs','tools/surface-nets.mjs','models/triposr.txt',
  'tools/vision.mjs','tools/vision-models.mjs','models/birefnet.txt','models/depth-anything.txt','models/onnxruntime.txt',
  ...Object.keys(models).map(name=>'models/'+name+'.onnx'),
  'docs/tint.md','examples/tint.json','evidence/photos/tint.jpg',
  'tools/read-text.ps1','tools/read-text.mjs','docs/story.md','examples/photo-story.json','evidence/photos/story.jpg','evidence/photos/editor.png',
  'docs/photos.md','examples/photo-can.json','examples/photo-phone.json','evidence/photos/can.jpg','evidence/photos/phone.jpg',
  'docs/first-ad.md','docs/windows.md','docs/licenses.md','docs/limitations.md','examples/first-ad.json',
  'fixtures/batch/korean.csv','fixtures/batch/sample.json','fixtures/catalog/index.json',
  ...['start','doctor','preflight','export','export-service','batch-service','benchmark','verify-local'].map(n=>'tools/'+n+'.mjs'),
  ...Object.keys(legal),
  ...JSON.parse(readFileSync('tools/local-sources.json','utf8')),
  ...Object.keys(catalog).map(id=>'evidence/products/ten/'+id+'.mp4'),
  ...['0607-unfold','1950-hero'].flatMap(n=>['evidence/reference/frames/'+n+'.jpg','evidence/renderer/'+n.replace(/^0/,'')+'.jpg']),
  ...['coverage.json','media.json','visual-review.json','review.html','first-ad.json','first-ad.jpg','first-ad.mp4',
    'performance.json','repeatability.json','recovery.json'].map(n=>'evidence/qa/'+n),
  ...Array.from({length:8},(_,i)=>'evidence/qa/projects/M'+(i+1)+'.json'),
  ...Array.from({length:8},(_,i)=>'evidence/qa/M'+(i+1)+'.jpg'),
]);
export const allowed=path=>files.has(path) && /^[a-z0-9][a-z0-9_./-]*$/i.test(path) && !path.includes('..');
const sha=b=>createHash('sha256').update(b).digest('hex');
const tar=args=>execFileSync(process.platform==='win32'?'tar.exe':'bsdtar',args,{windowsHide:true,stdio:'inherit'});
const blocked=/[a-z]:[\\/]+Users[\\/]|ghp_[a-zA-Z0-9]{20,}|github_pat_[A-Za-z0-9_]+|BEGIN [A-Z ]*PRIVATE KEY|sk-[a-zA-Z0-9]{24,}/i;

export async function packageLocal() {
  await mkdir('dist',{recursive:true});
  const dir=resolve(await mkdtemp('dist/local-'));
  const stage=join(dir,'studio');
  const archive='3D-Shorts-Windows-'+version+'.zip';
  const zip=join(dir,archive);
  const root=await realpath('.');
  const manifest={version,files:[]};
  for (const path of [...files].sort()) {
    if (!allowed(path)) throw Error('허용되지 않은 경로 '+path);
    const src=join(root,legal[path]??path);
    if (!(await lstat(src)).isFile() || await realpath(src)!==src) throw Error('연결된 파일 제외 '+path);
    let data=path.endsWith('.onnx')?await modelBytes(path.slice(7,-5)):await readFile(src);
    if (path==='package.json') {
      const pkg=JSON.parse(data);
      pkg.scripts={'setup:vision':'node tools/vision-models.mjs',start:'node tools/doctor.mjs --launch',doctor:'node tools/doctor.mjs',export:'node tools/export.mjs',verify:'node tools/verify-local.mjs'};
      data=Buffer.from(JSON.stringify(pkg,null,2)+'\n');
    }
    if (!/\.(mp4|jpg|onnx)$/.test(path)) {
      if (blocked.test(data.toString('utf8'))) throw Error('개인 경로 또는 인증 정보 확인 '+path);
      if (/\.(cmd|bat)$/.test(path)) data=Buffer.from(data.toString('utf8').replace(/\r?\n/g,'\r\n'));
    }
    const dest=join(stage,path);
    await mkdir(dirname(dest),{recursive:true});
    await writeFile(dest,data,{flag:'wx'});
    manifest.files.push({path,bytes:data.length,sha256:sha(data)});
  }
  await writeFile(join(stage,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
  const names=[...files,'manifest.json'].sort();
  const stamp=Date.UTC(2026,11,15)/1000;
  for (const name of names) await utimes(join(stage,name),stamp,stamp);
  await verifyLocal(stage);
  tar(['-a','-cf',zip,'-C',stage,...names]);
  const extracted=join(dir,'한글 전달본 확인');
  await mkdir(extracted);
  tar(['-xf',zip,'-C',extracted]);
  const count=await verifyLocal(extracted);
  const bytes=await readFile(zip);
  const report={archive,version,sha256:sha(bytes),bytes:bytes.length,files:count,checked:true};
  console.log(zip,report);
  return {extracted,report,zip};
}
if (import.meta.main) await packageLocal();
