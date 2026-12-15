import { fillPlayer } from '../player/serialize.js';
import { build } from 'esbuild';
import { readFile } from 'node:fs/promises';
import { dirname,join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root=fileURLToPath(new URL('../../',import.meta.url));
const read=async file=>(await readFile(join(root,file),'utf8')).replaceAll('\r\n','\n');
const modules={can:'packaging',cosmetic:'packaging',macbook:'macbook'};

// The studio normally registers the entire catalog. Keep only the requested
// model's registration in a single-ad build, without changing editor imports.
function productPlugin(id) {
  if (!Object.hasOwn(modules,id)) throw new Error('광고용 상품 모듈을 확인하세요.');
  return {
    name:'selected-product',
    setup(builder) {
      builder.onLoad({filter:/[\\/]products[\\/]index\.js$/},args=>({
        resolveDir:dirname(args.path),
        contents:[
          "import {registerProduct} from './registry.js';",
          "import {"+id+"} from './"+modules[id]+"/index.js';",
          'registerProduct('+id+');',
          "export {createProduct} from './registry.js';",
        ].join('\n'),
      }));
    },
  };
}
async function bundle(entry,plugins=[]) {
  const {outputFiles}=await build({
    absWorkingDir:root,entryPoints:[entry],bundle:true,format:'iife',
    write:false,minify:true,target:'es2022',plugins,
  });
  return outputFiles[0].text;
}

export async function playerTemplate(id) {
  const [template,license,player]=await Promise.all([
    read('src/player/index.html'),read('node_modules/three/LICENSE'),
    bundle('src/player/standalone.js',id ? [productPlugin(id)] : []),
  ]);
  return template
    .replace('/*LICENSE*/',()=>license)
    .replace('/*PLAYER*/',()=>player.replace(/<\/script/gi,'<\\/script'));
}

export async function playerBytes(job) {
  const [template,worker]=await Promise.all([playerTemplate(job.project.product.id),bundle('src/audio/worker.js')]);
  return Buffer.from(fillPlayer(template,job.project,worker));
}

export async function buildPlayer(job) {
  return job.save('html',await playerBytes(job));
}
