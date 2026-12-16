import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const script=fileURLToPath(new URL('./read-text.ps1',import.meta.url));
const missing='Windows 글자 인식을 사용할 수 없습니다. 상품 설명을 직접 입력하세요.';
let reading=false;

export async function readText(jpeg) {
  if (process.platform!=='win32') throw Error(missing);
  if (typeof jpeg!=='string' || jpeg.length>3600000 || !jpeg.startsWith('/9j/') ||
      jpeg.length%4!==0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(jpeg)) throw Error('글자를 읽을 이미지가 올바르지 않습니다.');
  if (reading) throw Error('다른 사진의 글자를 읽고 있습니다. 잠시 후 다시 시도하세요.');
  reading=true;
  try {
    return await new Promise((resolve,reject)=>{
      const proc=spawn('powershell.exe',['-NoLogo','-NoProfile','-NonInteractive','-File',script],
        {windowsHide:true,timeout:25000,stdio:['pipe','pipe','ignore']});
      let output='';
      proc.stdout.setEncoding('utf8');
      proc.stdout.on('data',chunk=>{output+=chunk;});
      proc.once('error',()=>reject(Error(missing)));
      proc.stdin.on('error',()=>{}); // early exit when the Windows language pack is absent
      proc.once('close',code=>{
        try {
          if (code!==0) throw Error();
          const {language,lines}=JSON.parse(output);
          resolve({language,text:lines.join('\n').slice(0,4000)});
        } catch {reject(Error(missing));}
      });
      proc.stdin.end(jpeg+'\n');
    });
  } finally {reading=false;}
}
