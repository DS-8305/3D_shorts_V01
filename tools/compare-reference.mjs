import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { build } from 'esbuild';
import { manifest, verified, digest, writeReport } from './reference.mjs';
import { resolveProfile } from '../src/project/profile.js';

const json = path => JSON.parse(readFileSync(path, 'utf8'));
const project = name => json('fixtures/projects/' + name + '.json');
const directory = 'evidence/renderer';
function save(name, jpeg) {
  const path = directory + '/' + name + '.jpg';
  const data = Buffer.from(jpeg.split(',')[1], 'base64');
  writeFileSync(path, data);
  return { path, sha256: digest(data) };
}

export async function compareReference(frames, baseline) {
  if (baseline.archive !== manifest.archive.sha256 || frames.length !== 11) throw Error('기준 자료가 다릅니다.');
  const source = await build({
    entryPoints: ['test/renderer-browser.js'], bundle: true, format: 'iife',
    globalName: 'checks', write: false, target: 'es2022',
  });
  const browser = await chromium.launch({ channel: process.env.BROWSER || baseline.channel, headless: true });
  const errors = [];
  try {
    const page = await browser.newPage({ offline: true, viewport: { width: 1920, height: 1080 } });
    page.on('pageerror', err => errors.push(err.message));
    page.on('request', req => { if (/^https?:/.test(req.url())) errors.push(req.url()); });
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
    await page.addScriptTag({ content: source.outputFiles[0].text });
    const reference = project('mac-reference');
    const { report, samples } = await page.evaluate(cfg => checks.verify(cfg), {
      reference, standard: project('mac-default'), can: project('can'), cosmetic: project('cosmetic'),
    });
    mkdirSync(directory, { recursive: true });
    report.samples = Object.fromEntries(Object.entries(samples).map(([key, jpg]) => [key, save(key, jpg)]));
    report.browser = browser.version();
    report.archive = baseline.archive;
    report.profile = resolveProfile(reference.output, 'v2');
    report.frames = [];
    await page.evaluate(cfg => checks.begin(cfg, 'output'), reference);
    for (const frame of frames) {
      const original = 'data:image/jpeg;base64,' + verified(frame, '.').toString('base64');
      const { jpeg, ...diff } = await page.evaluate(([seconds, ref]) => checks.compare(seconds, ref), [frame.seconds, original]);
      if (frame.name !== diff.name) throw Error('컷 불일치 ' + frame.name);
      const image = save(frame.frame + '-' + frame.name, jpeg);
      report.frames.push({ seconds: frame.seconds, frame: frame.frame, original: frame.path, ...diff, ...image });
      console.log(frame.seconds, frame.name, 'MAE', diff.mae.toFixed(6), 'max', diff.maxDelta, 'pixels', diff.changedPixels);
    }
    report.display = report.frames.filter(f => [5.06,6.61,11.75,13.23].includes(f.seconds)).map(f => f.seconds);
    await page.evaluate(() => checks.stop());
    await page.evaluate(cfg => checks.begin(cfg, 'preview'), reference);
    const cuts = new Set();
    const framesToPlay = report.profile.frameCount;
    for (let i = 0; i < framesToPlay; i += 120) {
      const list = await page.evaluate(([a,b]) => checks.play(a,b), [i,Math.min(i+120,framesToPlay)]);
      for (const cut of list) cuts.add(cut);
    }
    await page.evaluate(() => checks.stop());
    report.playback = { frames: framesToPlay, cuts: [...cuts], width: 480, height: 270 };
    if (errors.length) throw Error(errors.join('\n'));
    writeReport(directory + '/comparison.json', report);
    writeFileSync(directory + '/index.html', comparisonPage(report));
    console.log('WebGL', framesToPlay, 'frames,', cuts.size, 'cuts');
    if (report.frames.some(f => f.mae > .2 || f.maxDelta > 12)) throw Error('V2 기준과의 차이를 확인하세요.');
    return report;
  } finally {
    await browser.close();
  }
}

if (import.meta.main) {
  const shots = json('evidence/reference/shots.json');
  await compareReference(shots.frames, shots);
}

function comparisonPage(report) {
  const pairs = report.frames.map(f => `
    <article>
      <h2>${f.seconds.toFixed(2)} s · ${f.name} <small>RGB 평균 오차 ${f.mae.toFixed(6)} · 최대 ${f.maxDelta} / 255</small></h2>
      <div>
        <a href="../../${f.original}"><img alt="V2 원본" src="../../${f.original}"></a>
        <a href="../../${f.path}"><img alt="새 렌더러" src="../../${f.path}"></a>
      </div>
    </article>`).join('');
  return `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>3D Shorts · V2 장면 대조</title>
<style>
body{max-width:1720px;margin:auto;padding:24px;background:#101114;color:#f4f6f8;font:14px "Segoe UI","Malgun Gothic",sans-serif}
h1{margin:0;font-size:24px}p,small{color:#b6b9c2}small{font-size:12px;font-weight:400;float:right}
h2{font:600 15px "Segoe UI",sans-serif;margin:16px 0 8px}div{display:grid;grid-template-columns:1fr 1fr;gap:10px}
header{position:sticky;top:0;background:#101114;padding:10px 0;color:#c0f584}
img{width:100%;display:block;border-radius:6px}a{min-width:0}
@media(max-width:600px){body{padding:10px}small{display:block;float:none}}
</style></head>
<body><h1>3D Shorts · V2 장면 대조</h1>
<p>동일한 11개 시점을 1920 × 1080으로 캡처했습니다. 이미지를 누르면 원본 크기로 열립니다.</p>
<header><div><strong>V2 원본</strong><strong>새 렌더러</strong></div></header>${pairs}</body></html>`;
}
