import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { inspectTools } from './preflight.mjs';

export async function diagnoseWindows(report) {
  const tools=report??await inspectTools();
  const c=tools.checks;
  const hints=[];
  if (c.node===false) hints.push('Node.js 22.23.2 이상을 준비하세요.');
  if (c.lock===false) hints.push('처음 한 번 프로젝트 폴더에서 npm ci를 실행하세요.');
  if (!c.browser || !c.webgl2) hints.push('Chrome 또는 Edge에서 WebGL 2와 그래픽 가속을 확인하세요.');
  if (!c.ffmpeg || !c.h264 || !c.aac) hints.push('MP4에 필요한 FFmpeg와 libx264·AAC를 확인하세요. FFMPEG_PATH로 경로를 지정할 수 있습니다.');
  if (!c.ffprobe) hints.push('MP4 검사용 FFprobe를 FFmpeg 옆에 두거나 FFPROBE_PATH로 지정하세요.');
  const html=!!(c.browser && c.webgl2);
  return {tools,html,png:html,mp4:html && !!(c.node!==false && c.lock!==false && c.ffmpeg && c.h264 && c.aac && c.ffprobe),hints};
}

function openDefault(url) {
  if (process.env.STUDIO_NO_OPEN==='1' || process.platform!=='win32') return;
  const child=spawn('explorer.exe',[url],{stdio:'ignore',windowsHide:true,detached:true});
  child.on('error',()=>console.log('위 주소를 Chrome 또는 Edge에서 여세요.'));
  child.unref();
}

export async function launchWindows() {
  const {tools,mp4,hints}=await diagnoseWindows();
  console.log('3D Shorts · 쇼핑 쇼츠 스튜디오');
  for (const hint of hints) console.log('· '+hint);
  if (!tools.checks.node || !tools.checks.lock) {
    const url=pathToFileURL(resolve('preview/3D_shorts_V01.html')).href;
    console.log('지금은 preview 폴더의 단독 편집기를 사용하세요. 로컬 일괄 제작과 MP4는 준비 후 사용할 수 있습니다.');
    openDefault(url);
    process.exitCode=1;
    return;
  }
  if (!mp4) console.log('MP4 제작을 사용할 수 없습니다. 지원되는 브라우저에서 HTML과 PNG를 저장할 수 있습니다.');
  else console.log('HTML · PNG · MP4 사용 가능');
  if (tools.browser?.webgl2) process.env.BROWSER=tools.browser.channel;
  const {createExportSession}=await import('./export-service.mjs');
  const {startEditor}=await import('./start.mjs');
  const session=createExportSession({tools});
  const server=await startEditor({session,port:Number(process.env.PORT||0)});
  console.log('저장 위치 · '+session.root);
  console.log('편집기 · '+server.url);
  console.log('종료하려면 이 창에서 Q를 입력하고 Enter를 누르세요.');
  openDefault(server.url);
  let closing=false;
  async function close() {
    if (closing) return;
    closing=true;
    process.stdin.pause();
    await server.close();
    console.log('편집기를 종료했습니다.');
  }
  process.once('SIGINT',close);
  process.once('SIGTERM',close);
  process.stdin.setEncoding('utf8');
  process.stdin.on('data',line=>{if (line.trim().toLowerCase()==='q') close();});
}

if (import.meta.main) {
  if (process.argv.includes('--launch')) await launchWindows();
  else console.log(JSON.stringify(await diagnoseWindows(),null,2));
}
