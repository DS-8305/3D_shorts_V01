import { build } from 'esbuild';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { verified, manifest } from './reference.mjs';

const read = path => readFileSync(path, 'utf8');
const shots = JSON.parse(read('evidence/reference/shots.json'));
const data = {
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
  entryPoints: ['src/review/app.js'], bundle: true, format: 'iife', target: 'es2022', write: false,
});
const output = read('src/review/index.html')
  .replace('/*STYLES*/', () => read('src/review/style.css'))
  .replace('/*DATA*/', () => JSON.stringify(data).replaceAll('<', '\\u003c'))
  .replace('/*APP*/', () => bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'));
mkdirSync('dist', { recursive: true });
writeFileSync('dist/3D_shorts_V01.html', output);
console.log('dist/3D_shorts_V01.html');
