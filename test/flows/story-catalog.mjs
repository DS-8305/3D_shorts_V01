// Optional Windows/Korean OCR diagnostic. These ten fixtures are regression
// samples with printed titles, not a measure of accuracy on unseen photographs.
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { join,resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const source=resolve(process.argv[2]??'.');
const local=path=>import(pathToFileURL(join(source,path)).href);
const {startEditor}=await local('tools/start.mjs');
const {createExportSession}=await local('tools/export-service.mjs');
const {catalog}=await local('src/products/catalog.js');
const root=await mkdtemp(resolve('dist/story-catalog-'));
console.log(root);
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true});
const server=await startEditor({session:createExportSession({root})});
const missed=[];
try {
  const page=await browser.newPage({viewport:{width:1440,height:970}});
  await page.goto(server.url);
  for(const id of Object.keys(catalog)){
    await page.click('#quickStory');
    await page.setInputFiles('#storyFiles','evidence/products/ten/'+id+'-9x16.jpg');
    await page.waitForSelector('#storyApply:enabled',{timeout:145000});
    assert.ok(await page.isChecked('#storyBuild'));
    // Verify the suggestions users see after opting into the template path.
    await page.uncheck('#storyBuild');
    const data=await page.evaluate(()=>{
      const field=name=>document.getElementById('story'+name);
      return [field('Model').value,field('Info').innerText,field('Sensitivity').value,
        field('Name').value,field('Reason').innerText,field('Speed').value];
    });
    console.log(id,data.join(' / '));
    if(data[0]!==id) missed.push(id);
    assert.equal(data.at(-1),'120');
    await page.locator('#storyPreview').screenshot({path:join(root,id+'.png')});
    await page.click('#storyClose');
  }
  await page.setInputFiles('#file',join(source,'examples/photo-story.json'));
  await page.waitForSelector('#storyRemove');
  assert.equal(await page.inputValue('#fps'),'120');
  assert.equal(await page.getAttribute('#seek','max'),'2399');
  assert.deepEqual(missed,[],'추천 결과가 달라진 상품과 Windows OCR 언어를 확인하세요.');
  console.log('PASS 10 models and embedded 2400-frame project');
} finally {
  await browser.close();
  await server.close();
}
