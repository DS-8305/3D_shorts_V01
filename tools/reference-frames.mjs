import { chromium } from 'playwright-core';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { shot, FPS, FRAMES } from '../reference/v2/src/timeline.js';
import { digest, manifest, verified, writeReport } from './reference.mjs';

const times = [0.88, 2.38, 3.25, 5.06, 6.61, 8.42, 11.75, 13.23, 14, 16.25, 19.14];

// Compare decoded pixels, including when only JPEG metadata differs.
async function compareImages([first, second]) {
  const decode = async src => {
    const image = new Image();
    image.src = src;
    await image.decode();
    if (image.width !== innerWidth || image.height !== innerHeight) throw Error('크기 불일치');
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.canvas.width = image.width;
    ctx.canvas.height = image.height;
    ctx.drawImage(image, 0, 0);
    return ctx.getImageData(0, 0, image.width, image.height).data;
  };
  const a = await decode(first);
  const b = await decode(second);
  let maxDelta = 0, changedPixels = 0;
  for (let i = 0; i < a.length; i += 4) {
    const change = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2]));
    if (change > 0) changedPixels++;
    maxDelta = Math.max(maxDelta, change);
  }
  return { changedPixels, maxDelta };
}

export async function sampleReference(secondsList, profile) {
  const tests = JSON.parse(readFileSync('evidence/reference/tests.json'));
  if (!tests.passed || tests.archive !== manifest.archive.sha256) {
    throw Error('먼저 npm run check:reference로 원본을 검증하세요.');
  }
  const file = manifest.excluded.find(f => f.path === 'MacBook-M6-Pro-V2.html');
  verified(file, 'dist/reference');
  const url = pathToFileURL(resolve('dist/reference', file.path)).href + '?capture=1';
  const channel = tests.tools.browser.channel;
  const browser = await chromium.launch({ headless: true, channel });
  const report = {
    archive: tests.archive, ...profile, fps: FPS, frameCount: FRAMES, channel,
    browser: browser.version(), format: 'JPEG 0.972', capturedAt: new Date().toISOString(),
    frames: [],
  };
  const first = new Map();
  const errors = [];
  try {
    for (const repeat of [false, true]) {
      const page = await browser.newPage({ viewport: profile, offline: true, deviceScaleFactor: 1 });
      page.on('pageerror', error => errors.push(error.message));
      page.on('request', r => { if (/^https?:/i.test(r.url())) errors.push('외부 요청'); });
      page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
      await page.goto(url);
      report.fonts = await page.evaluate(async () => {
        await document.fonts.ready;
        return getComputedStyle(document.body).fontFamily;
      });
      for (const seconds of secondsList) {
        const jpeg = await page.evaluate(t => window.drawFrame(t), seconds);
        if (errors.length) throw Error(errors.join('\n'));
        if (!repeat) {
          first.set(seconds, jpeg);
          continue;
        }
        const original = first.get(seconds);
        const difference = await page.evaluate(compareImages, [original, jpeg]);
        const frame = Math.round(seconds * FPS);
        const name = shot(seconds).name;
        const path = 'evidence/reference/frames/' + String(frame).padStart(4, '0') + '-' + name + '.jpg';
        const bytes = Buffer.from(original.split(',')[1], 'base64');
        report.frames.push({
          seconds, frame, name, extra: name === 'orbit', path,
          sha256: digest(bytes), ...difference,
        });
        console.log(seconds, name, difference);
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
  mkdirSync('evidence/reference/frames', { recursive: true });
  for (const frame of report.frames) {
    writeFileSync(frame.path, Buffer.from(first.get(frame.seconds).split(',')[1], 'base64'));
  }
  writeReport('evidence/reference/shots.json', report);
  return report;
}

if (import.meta.main) await sampleReference(times, { width: 1920, height: 1080 });
