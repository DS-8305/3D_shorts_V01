import { build } from 'esbuild';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { verified, manifest } from './reference.mjs';
import { playerTemplate } from '../src/export/html.mjs';

const read = path => readFileSync(path, 'utf8').replaceAll('\r\n', '\n');
const shots = JSON.parse(read('evidence/reference/shots.json'));
const products = JSON.parse(read('evidence/products/results.json'));
const wearables = JSON.parse(read('evidence/products/eight.json'));
const templates=JSON.parse(read('fixtures/catalog/index.json'));
const icons=JSON.parse(read('evidence/products/ten/icons.json'));
const worker = await build({
  entryPoints: ['src/audio/worker.js'], bundle: true, format: 'iife', target: 'es2022', write: false, minify: true,
});
const data = {
  offlinePlayer: await playerTemplate(),
  examples:Object.fromEntries(templates.map(({example})=>[example,read('fixtures/projects/'+example+'.json')])),
  worker: worker.outputFiles[0].text,
  icons: Object.fromEntries([...products.details,...wearables.images,...icons].filter(i=>i.file.startsWith('icon-')).map(i=>[
    i.file.slice(5,-4),'data:image/jpeg;base64,'+verified({...i,path:i.file},icons.includes(i)?'evidence/products/ten':'evidence/products').toString('base64'),
  ])),
  frames: shots.frames.map(f => ({
    name: f.name, frame: f.frame, seconds: f.seconds,
    image: 'data:image/jpeg;base64,' + verified(f, '.').toString('base64'),
  })),
};
const player = manifest.excluded.find(f => f.path === 'MacBook-M6-Pro-V2.html');
if (existsSync('dist/reference/' + player.path)) {
  data.player = verified(player, 'dist/reference').toString('utf8');
}
const bundle = await build({
  entryPoints: ['src/editor/main.js'], bundle: true, format: 'iife', target: 'es2022', write: false, minify: true,
});
const output = read('src/editor/index.html')
  .replace('<head>', () => '<head>\n<!-- Three.js\n' + read('node_modules/three/LICENSE') + '\n-->')
  .replace('/*STYLES*/', () => read('src/editor/layout.css'))
  .replace('/*DATA*/', () => JSON.stringify(data).replaceAll('<', '\\u003c'))
  .replace('/*APP*/', () => bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'));
mkdirSync('dist', { recursive: true });
writeFileSync('dist/3D_shorts_V01.html', output);
console.log('dist/3D_shorts_V01.html');
