import { mkdirSync, mkdtempSync, rmSync, writeFileSync, realpathSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { inspectTools } from './preflight.mjs';
import { manifest, digest, verified, writeReport } from './reference.mjs';

function runNpm(command, cwd, channel, steps) {
  const npm = process.env.npm_execpath;
  if (!npm) throw new Error('npm run check:reference 명령으로 실행하세요.');
  const env = { ...process.env, BROWSER: channel };
  delete env.V1_SOURCE;
  const result = spawnSync(process.execPath, [npm, ...command.split(' ')], {
    cwd, env, encoding: 'utf8', windowsHide: true, timeout: 180000,
  });
  console.log(result.stdout);
  if (result.stderr) console.error(result.stderr);
  steps.push({ command: 'npm ' + command, exitCode: result.status });
  if (result.error) throw result.error;
  return result.stdout;
}

export async function checkReference(source, tools) {
  if (!tools.html) throw new Error('npm run preflight에서 HTML 제작 환경을 확인하세요.');
  const report = {
    archive: source.archive.sha256, checkedAt: new Date().toISOString(), tools,
    steps: [], builds: {}, passed: false,
  };
  const temp = realpathSync(tmpdir());
  const dir = mkdtempSync(join(temp, 'ad-studio-v2-'));
  try {
    for (const file of source.files) {
      const target = resolve(dir, file.path);
      if (!target.startsWith(dir + (process.platform === 'win32' ? '\\' : '/'))) {
        throw new Error('잘못된 V2 경로');
      }
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, verified(file, 'reference/v2'), { flag: 'wx' });
    }
    const run = command => runNpm(command, dir, tools.browser.channel, report.steps);
    for (const command of ['ci --offline --no-audit --no-fund', 'run build', 'run compare']) {
      run(command);
      if (report.steps.at(-1).exitCode !== 0) throw new Error('V2 준비 실패 ' + command);
    }
    const html = source.excluded.filter(f => f.path.endsWith('.html'));
    const builds = html.map(file => {
      const data = verified(file, dir);
      report.builds[file.path] = digest(data);
      return { file, data };
    });
    const out = run('test');
    report.film = Object.fromEntries([...out.matchAll(/^# (tests|pass|fail|skipped) (\d+)/gm)]
      .map(([, key, n]) => [key, Number(n)]));
    run('run check:browser');
    run('run check:compare');
    const { tests, pass, fail, skipped } = report.film;
    report.passed = tests === 11 && pass === 11 && fail === 0 && skipped === 0 &&
      report.steps.every(s => s.exitCode === 0);
    if (report.passed) {
      mkdirSync('dist/reference', { recursive: true });
      for (const { file, data } of builds) writeFileSync(join('dist/reference', file.path), data);
    }
    return report;
  } finally {
    if (dirname(dir) === temp && realpathSync(dir) === dir) {
      rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
    }
    writeReport('evidence/reference/tests.json', report);
  }
}

if (import.meta.main) {
  const result = await checkReference(manifest, await inspectTools());
  if (!result.passed) process.exitCode = 1;
}
