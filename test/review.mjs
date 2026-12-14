import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const report = 'dist/3D_shorts_V01.html';
assert.ok(existsSync(report), '오프라인 검수 화면이 없습니다.');
const result = JSON.parse(readFileSync('evidence/reference/tests.json'));
const channel = process.env.BROWSER || result.tools.browser.channel;
const browser = await chromium.launch({ channel, headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, offline: true });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', req => { if (/^https?:/.test(req.url())) errors.push(req.url()); });
  await page.goto(pathToFileURL(resolve(report)).href);
  const label = selector => page.locator(selector).innerText();
  const click = selector => page.locator(selector).click();
  assert.equal(await page.locator('#strip button').count(), 11);
  assert.equal(await page.locator('#frame').evaluate(el => el.naturalWidth), 1920);
  assert.match(await label('#position'), /1950/);
  await page.screenshot({ path: 'evidence/review.jpg', quality: 92, fullPage: true });
  if (await page.isVisible('#play')) {
    const playback = page.context().waitForEvent('page');
    await click('#play');
    const tab = await playback;
    await tab.waitForFunction(() => Number(document.querySelector('#seek')?.value) > 0.1);
    assert.equal(await tab.isVisible('#notice'), false);
    await tab.close();
  }
  await page.keyboard.press('ArrowLeft');
  assert.match(await label('#position'), /1680/);
  await page.locator('#strip button').nth(3).click();
  assert.match(await label('#position'), /607/);

  await click('#v2');
  assert.match(await label('#spec'), /2,492/);
  assert.equal(await page.isDisabled('#fps'), true);
  await page.fill('#name', '테스트 V2');
  await click('#standard');
  await click('#v2');
  assert.equal(await page.inputValue('#name'), '테스트 V2');
  await click('#standard');
  await page.getByRole('button', { name: '9:16', exact: true }).click();
  await page.selectOption('#duration', '5');
  assert.match(await label('#spec'), /1080 × 1920.*300/);
  await click('#titleTab');
  await page.fill('#productName', '<b>새로운 시작</b>');
  await page.fill('#tagline', '따옴표 "테스트"\n다음 줄');
  assert.equal(await page.locator('#errors').isVisible(), false);
  assert.equal(await page.locator('canvas').evaluate(canvas => {
    const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
    return data.some((v, i) => i % 4 === 0 && v > 230);
  }), true);
  assert.equal(await page.locator('b').count(), 0);
  await page.locator('#stage').screenshot({ path: 'dist/title.png' });
  const download = page.waitForEvent('download');
  await click('#save');
  const saved = readFileSync(await (await download).path(), 'utf8');
  const project = JSON.parse(saved);
  assert.equal(project.brand.productName, '<b>새로운 시작</b>');
  assert.equal(project.brand.tagline, '따옴표 "테스트"\n다음 줄');
  assert.equal(project.output.aspect, '9:16');
  assert.equal(project.direction.duration, 5);
  await page.fill('#name', '긴'.repeat(800));
  await page.locator('#errors').waitFor({ state: 'visible' });
  assert.match(await label('#errors'), /brand.name/);
  const open = text => page.setInputFiles('#file', {
    name: 'test.json', mimeType: 'application/json', buffer: Buffer.from(text),
  });
  await open(saved);
  await page.locator('#errors').waitFor({ state: 'hidden' });
  assert.equal(await page.inputValue('#name'), project.brand.name);
  await open('{"schemaVersion":99}');
  await page.locator('#errors').waitFor({ state: 'visible' });
  assert.equal(await page.inputValue('#productName'), project.brand.productName);
  await open(readFileSync('fixtures/projects/mac-default.json', 'utf8'));
  await page.locator('#errors').waitFor({ state: 'hidden' });
  await click('#shotTab');
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
  await page.locator('#strip button').last().click();
  assert.match(await label('#position'), /2297/);
  await page.screenshot({ path: 'dist/mobile.jpg', quality: 90, fullPage: true });
  assert.deepEqual(errors, []);
  console.log('PASS: offline frames, keyboard, profiles, canvas, JSON download/reopen, invalid input, mobile');
} finally {
  await browser.close();
}
