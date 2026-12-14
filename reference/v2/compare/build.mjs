import {build} from 'esbuild';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const legacy=resolve(root,process.env.V1_SOURCE||'compare/v1');
const output=await build({
  absWorkingDir:root,entryPoints:['compare/viewer.js'],bundle:true,format:'iife',target:'es2022',
  alias:{legacy,three:resolve(root,'node_modules/three')},
  minify:true,write:false,legalComments:'none'
});
const template=await readFile(resolve(root,'compare/viewer.html'),'utf8');
const license=await readFile(resolve(root,'node_modules/three/LICENSE'),'utf8');
const script=output.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const document=template.replace('<!--BUNDLE-->',()=>'<!-- Three.js\n'+license+'\n--><script>'+script+'</script>');
await writeFile(resolve(root,'MacBook-M6-Pro-Compare.html'),document);
console.log('Offline comparison built',Math.ceil(Buffer.byteLength(document)/1024),'KiB');
