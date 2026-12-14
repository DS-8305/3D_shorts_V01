import {build} from 'esbuild';
import {readFile,writeFile} from 'node:fs/promises';
const result=await build({entryPoints:['src/main.js'],bundle:true,format:'iife',target:'es2022',minify:true,legalComments:'none',write:false});
const license=await readFile('node_modules/three/LICENSE','utf8');
const page=await readFile('src/page.html','utf8');
const js=result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const output=page.replace('<!--THREE-LICENSE-->',()=> '<!-- Three.js\n'+license+'\n-->').replace('<!--FILM-->',()=>'<script>'+js+'</script>');
await writeFile('MacBook-M6-Pro-V2.html',output);
console.log('Standalone HTML',Math.ceil(Buffer.byteLength(output)/1024),'KiB');
