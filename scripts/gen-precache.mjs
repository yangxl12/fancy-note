#!/usr/bin/env node
// =========================================================
// 生成 precache.js：Service Worker 的预缓存清单
// 用法：node scripts/gen-precache.mjs
// =========================================================

import { readdirSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const DIRS = ['css', 'js', 'assets/icons'];
const FILES = ['./index.html', './manifest.webmanifest'];
const EXT = new Set(['.css', '.js', '.png', '.svg', '.webmanifest', '.html']);

function walk(dir) {
  const out = [];
  const abs = join(ROOT, dir);
  if (!existsSync(abs)) return out;
  for (const entry of readdirSync(abs)) {
    const full = join(abs, entry);
    const st = statSync(full);
    if (st.isDirectory()) out.push(...walk(join(dir, entry)));
    else if (EXT.has(entry.slice(entry.lastIndexOf('.')))) out.push('./' + relative(ROOT, full).replace(/\\/g, '/'));
  }
  return out;
}

const files = [...FILES, ...DIRS.flatMap(walk)].sort();

const body = `/* 由 scripts/gen-precache.mjs 自动生成，请勿手改 */
self.__PRECACHE__ = {
  files: ${JSON.stringify(files, null, 2).replace(/\n/g, '\n  ')}
};
`;

writeFileSync(join(ROOT, 'precache.js'), body, 'utf8');
console.log(`[precache] 已写入 ${files.length} 个文件 → precache.js`);
files.forEach((f) => console.log('  ' + f));
