import { ffmpegPath } from '../src/export/media-tools.mjs';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { platform, arch, release } from 'node:os';

const requirements = {
  node: ['Node.js 22+', 'HTML 빌드와 MP4 제작'],
  lock: ['package-lock.json / npm ci', 'HTML 빌드와 MP4 제작'],
  browser: ['Chrome 또는 Edge', 'HTML 미리보기와 MP4 캡처'],
  webgl2: ['WebGL 2', 'HTML 미리보기와 MP4 캡처'],
  ffmpeg: ['FFmpeg', 'MP4 인코딩'],
  ffprobe: ['FFprobe', 'MP4 결과 검증'],
  h264: ['H.264 (libx264)', 'MP4 비디오'],
  aac: ['AAC', 'MP4 오디오'],
};

export function assessTools(checks) {
  const issues = Object.entries(requirements)
    .filter(([key]) => !checks[key])
    .map(([, [tool, impact]]) => ({ tool, impact }));
  return {
    html: Boolean(checks.node && checks.lock && checks.browser && checks.webgl2),
    mp4: issues.length === 0,
    issues,
  };
}

function versionsMatch() {
  const read = name => JSON.parse(readFileSync(new URL('../' + name, import.meta.url), 'utf8'));
  try {
    const pkg = read('package.json');
    const lock = read('package-lock.json').packages;
    return Object.entries({ ...pkg.dependencies, ...pkg.devDependencies }).every(([name, version]) =>
      lock['node_modules/' + name]?.version === version &&
      read('node_modules/' + name + '/package.json').version === version);
  } catch {
    return false;
  }
}

function run(exe, ...args) {
  const result = spawnSync(exe, args, { encoding: 'utf8', windowsHide: true, timeout: 15000 });
  return result.status === 0 ? result.stdout : '';
}

async function probeBrowser(channels) {
  let found = null;
  for (const channel of channels) {
    let browser;
    try {
      const { chromium } = await import('playwright-core');
      browser = await chromium.launch({ channel, headless: true });
      found = { channel, version: browser.version(), webgl2: false };
      const page = await browser.newPage({ offline: true });
      const renderer = await page.evaluate(() => {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return null;
        const info = gl.getExtension('WEBGL_debug_renderer_info');
        return gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
      });
      if (renderer) return { ...found, webgl2: true, renderer };
    } catch (error) {
      console.error(channel + ' 실행 실패', error.message.split('\n')[0]);
    } finally {
      await browser?.close();
    }
  }
  return found;
}

export async function inspectTools({
  ffmpeg = ffmpegPath(),
  ffprobe = process.env.FFPROBE_PATH || (dirname(ffmpeg) === '.' ? 'ffprobe' :
    join(dirname(ffmpeg), process.platform === 'win32' ? 'ffprobe.exe' : 'ffprobe')),
  browser = process.env.BROWSER ? [process.env.BROWSER] : ['chrome', 'msedge'],
} = {}) {
  const engine = await probeBrowser(browser);
  const encoder = run(ffmpeg, '-version').split(/\s+/);
  const probe = run(ffprobe, '-version').split(/\s+/);
  const codecs = encoder[0] === 'ffmpeg' ? run(ffmpeg, '-hide_banner', '-encoders') : '';
  const checks = {
    node: Number(process.versions.node.split('.')[0]) >= 22,
    lock: versionsMatch(), browser: Boolean(engine), webgl2: Boolean(engine?.webgl2),
    ffmpeg: encoder[0] === 'ffmpeg', ffprobe: probe[0] === 'ffprobe',
    h264: /^\s*V\S+\s+libx264\s/m.test(codecs), aac: /^\s*A\S+\s+aac\s/m.test(codecs),
  };
  return {
    platform: [platform(), release(), arch()].join(' '), node: process.version,
    browser: engine, ffmpeg: encoder[2] ?? null, ffprobe: probe[2] ?? null,
    checks, ...assessTools(checks),
  };
}

if (import.meta.main) {
  const report = await inspectTools();
  console.log(JSON.stringify(report, null, 2));
  if (!report.html) process.exitCode = 1;
}
