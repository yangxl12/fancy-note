#!/usr/bin/env node
// =========================================================
// 发版：同步版本号并重建预缓存清单
// 用法：node scripts/release.mjs 1.0.1 ["更新说明"]
// =========================================================

import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const version = process.argv[2];
const notes = process.argv[3] || '';

if (!version || !/^\d+\.\d+\.\d+(-[\w.]+)?$/.test(version)) {
  console.error('用法：node scripts/release.mjs <x.y.z> ["更新说明"]');
  process.exit(1);
}

const today = new Date().toISOString().slice(0, 10);
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const write = (p, s) => writeFileSync(join(ROOT, p), s, 'utf8');

/* 1. js/core/version.js */
write(
  'js/core/version.js',
  read('js/core/version.js')
    .replace(/APP_VERSION = '[^']+'/, `APP_VERSION = '${version}'`)
    .replace(/BUILD_DATE = '[^']+'/, `BUILD_DATE = '${today}'`)
);

/* 2. version.json */
const current = JSON.parse(read('version.json'));
write(
  'version.json',
  JSON.stringify(
    {
      version,
      build: today,
      notes: notes || current.notes || ''
    },
    null,
    2
  ) + '\n'
);

/* 3. sw.js */
const sw = read('sw.js');
if (!/const VERSION = '[^']+'/.test(sw)) {
  console.error('sw.js 中未找到 VERSION 常量');
  process.exit(1);
}
write('sw.js', sw.replace(/const VERSION = '[^']+'/, `const VERSION = '${version}'`));

/* 4. 预缓存清单 */
execFileSync(process.execPath, [join(ROOT, 'scripts', 'gen-precache.mjs')], { stdio: 'inherit' });

console.log(`\n[release] 版本已同步为 v${version}（${today}）`);
console.log('接下来：');
console.log('  git add -A');
console.log(`  git commit -m "chore(release): v${version}"`);
console.log(`  git tag v${version} && git push origin main --tags`);
