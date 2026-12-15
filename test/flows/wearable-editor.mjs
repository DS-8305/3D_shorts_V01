import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {catalog} from '../../src/products/catalog.js';

export async function checkWearableEditor(page,save,open) {
  const select=id=>page.click('#products button[data-product="'+id+'"]');
  const stored=[];
  assert.equal(Object.keys(catalog).length,10);
  assert.deepEqual(await page.locator('#products button').evaluateAll(items=>items.filter(b=>b.scrollWidth>b.clientWidth).map(b=>b.textContent)),[]);
  for (const id of Object.keys(catalog)) {
    await select(id);
    await page.click('#new');
    if (id==='sneaker') {
      await page.selectOption('#pairs','single');
      await page.fill('#lengthMm','310');
      await page.fill('#laceColor','#7c2700');
      assert.equal(await page.locator('#drive,#movement,#face').count(),0);
    }
    if (id==='car') {
      await page.selectOption('#drive','park');
      await page.fill('#widthMm','2000');
      assert.equal(await page.locator('#pairs,#bandMm,#caseMode').count(),0);
    }
    if (id==='smartwatch') {
      await page.selectOption('#face','digits');
      await page.fill('#bandMm','220');
      await page.fill('#bandColor','#a14a25');
      await page.fill('#startTime','23:59:59');
      assert.equal(await page.locator('#movement,#caseMode').count(),0);
    }
    if (id==='earbuds') {
      await page.selectOption('#caseMode','return');
      await page.fill('#leftColor','#82cafc');
      await page.fill('#openingDeg','116');
      assert.equal(await page.locator('#startTime,#movement,#band,#face').count(),0);
    }
    if (id==='watch') {
      assert.ok(await page.isHidden('#bandColor'));
      await page.selectOption('#band','leather');
      assert.ok(await page.isVisible('#bandColor'));
      await page.selectOption('#movement','tick');
      await page.fill('#startTime','03:30:00');
      assert.equal(await page.locator('#caseMode,#face').count(),0);
    }
    const value=await save();
    const parsed=JSON.parse(value);
    assert.equal(parsed.product.id,id);
    if (id==='smartwatch') assert.equal(parsed.product.options.startTime,'23:59:59');
    if (id==='sneaker') assert.equal(parsed.product.options.pairs,'single');
    if (id==='car') assert.equal(parsed.product.options.drive,'park');
    if (id==='earbuds') assert.equal(parsed.product.options.rightColor,'#edefff');
    if (id==='watch') assert.equal(parsed.product.options.movement,'tick');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
    stored.push(value);
  }
  for (const value of stored.reverse()) {
    const id=JSON.parse(value).product.id;
    await open(value);
    await page.waitForFunction(id=>document.querySelector('#products [aria-pressed=true]')?.dataset.product===id,id);
    assert.deepEqual(JSON.parse(await save()),JSON.parse(value));
    assert.ok(await page.isHidden('#renderError'));
  }
  const invalid=JSON.parse(stored.find(s=>JSON.parse(s).product.id==='earbuds'));
  invalid.product.options.movement='tick';
  await open(JSON.stringify(invalid));
  await page.locator('#errors').waitFor({state:'visible'});
  assert.match(await page.innerText('#errors'),/movement/);
  await page.click('#recover');
  await page.setViewportSize({width:1440,height:960});
  const demo=readFileSync('fixtures/projects/sneaker.json','utf8');
  await open(demo);
  await page.locator('#pairs').waitFor();
  await page.locator('#renderError').waitFor({state:'hidden'});
  assert.deepEqual(JSON.parse(await save()),JSON.parse(demo));
  await page.screenshot({path:'dist/catalog-editor.jpg',fullPage:true,quality:92});
  const long=readFileSync('fixtures/projects/watch-20s-120.json','utf8');
  await open(long);
  await page.waitForFunction(()=>document.querySelector('#fps').value==='120' && document.querySelector('#duration').value==='20');
  assert.deepEqual(JSON.parse(await save()),JSON.parse(long));
  assert.match(await page.innerText('#spec'),/2,400/);
  await page.click('#openBoard');
  assert.equal(await page.locator('#boardRows canvas').count(),21);
  assert.doesNotMatch(await page.innerText('#boardRows'),/undefined/);
  await page.click('#closeBoard');
  await page.screenshot({path:'dist/wearable-editor.jpg',fullPage:true,quality:92});
  console.log('PASS editor cycle, controls, ten JSON round trips, 20s/120fps and 7 scenes');
}
