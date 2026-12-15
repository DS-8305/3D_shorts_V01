import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { join,resolve } from 'node:path';
import { readdir } from 'node:fs/promises';
import { packageLocal } from '../../tools/package-local.mjs';
import { verifyLocal } from '../../tools/verify-local.mjs';
import { firstAd } from './first-ad.mjs';
import { save,qa } from '../matrix/render.mjs';

const {extracted,report}=await packageLocal();
assert.ok(process.env.npm_execpath,'npm run check:package로 실행하세요.');
execFileSync(process.execPath,[process.env.npm_execpath,'ci','--offline','--no-audit','--no-fund'],
  {cwd:extracted,windowsHide:true,stdio:'inherit'});
const first=await firstAd(extracted,resolve('dist'));
assert.equal(first.frames,150);
assert.ok((await readdir(join(extracted,'exports','첫 광고'))).length);
assert.equal(await verifyLocal(extracted),report.files);
const summary={...report,reopened:first.reopened,launcher:first.launcher,shutdown:first.shutdown,
  frames:first.frames,browser:first.version,seconds:first.seconds};
await save(qa+'/bundle.json',summary);
console.log('Bundle OK',summary);
