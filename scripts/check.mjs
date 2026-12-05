#!/usr/bin/env node
// =========================================================
// 自检：语法、预缓存清单、i18n 键完整性
// 用法：node scripts/check.mjs
// =========================================================

import { readFileSync, readdirSync, statSync, existsSync, mkdirSync, copyFileSync, rmSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let failed = 0;
const fail = (msg) => {
  failed++;
  console.error('  ✗ ' + msg);
};
const ok = (msg) => console.log('  ✓ ' + msg);

function walk(dir, ext) {
  const out = [];
  const abs = join(ROOT, dir);
  if (!existsSync(abs)) return out;
  for (const entry of readdirSync(abs)) {
    const full = join(abs, entry);
    if (statSync(full).isDirectory()) out.push(...walk(join(dir, entry), ext));
    else if (!ext || entry.endsWith(ext)) out.push(full);
  }
  return out;
}

/* ---------- 1. 语法检查 ---------- */
console.log('\n[1/4] JavaScript 语法');
const tmp = join(ROOT, '.tmp');
mkdirSync(tmp, { recursive: true });
const jsFiles = [join(ROOT, 'sw.js'), join(ROOT, 'precache.js'), ...walk('js', '.js'), ...walk('scripts', '.mjs')];
let syntaxErrors = 0;
for (const file of jsFiles) {
  const name = relative(ROOT, file).replace(/[\\/]/g, '_') + '.mjs';
  const target = join(tmp, name);
  copyFileSync(file, target);
  try {
    execFileSync(process.execPath, ['--check', target], { stdio: 'pipe' });
  } catch (err) {
    syntaxErrors++;
    fail(`${relative(ROOT, file)}\n${String(err.stderr || err.message).trim()}`);
  }
}
rmSync(tmp, { recursive: true, force: true });
if (!syntaxErrors) ok(`${jsFiles.length} 个文件语法通过`);

/* ---------- 1b. 导入导出名称一致性 ---------- */
console.log('\n[1b] 模块导入导出');
const srcOf = (file) => readFileSync(file, 'utf8');
let importErrors = 0;
for (const file of walk('js', '.js')) {
  const src = srcOf(file);
  for (const m of src.matchAll(/import\s*\{([^}]+)\}\s*from\s*'([^']+)'/g)) {
    const names = m[1].split(',').map((s) => s.trim().split(/\s+as\s+/)[0]).filter(Boolean);
    const target = join(dirname(file), m[2]);
    if (!existsSync(target)) {
      importErrors++;
      fail(`${relative(ROOT, file)} 引用了不存在的模块 ${m[2]}`);
      continue;
    }
    const tsrc = srcOf(target);
    for (const name of names) {
      const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const exported =
        new RegExp(`export\\s+(async\\s+)?(function|const|let|class)\\s+${escaped}(?![A-Za-z0-9_$])`).test(tsrc) ||
        new RegExp(`export\\s*\\{[^}]*(?<![A-Za-z0-9_$])${escaped}(?![A-Za-z0-9_$])`).test(tsrc);
      if (!exported) {
        importErrors++;
        fail(`${relative(ROOT, file)} 从 ${m[2]} 导入了未导出的 ${name}`);
      }
    }
  }
}
if (!importErrors) ok('导入导出名称一致');

/* ---------- 2. 预缓存清单 ---------- */
console.log('\n[2/4] 预缓存清单');
if (!existsSync(join(ROOT, 'precache.js'))) {
  fail('precache.js 不存在，运行 npm run release 或 node scripts/gen-precache.mjs');
} else {
  const src = readFileSync(join(ROOT, 'precache.js'), 'utf8');
  const match = src.match(/files:\s*(\[[\s\S]*?\])\s*\n\};/);
  let files = [];
  try {
    files = JSON.parse(match[1]);
  } catch (e) {
    fail('precache.js 解析失败');
  }
  const missing = files.filter((f) => !existsSync(join(ROOT, f)));
  if (missing.length) missing.forEach((f) => fail(`清单里的文件不存在：${f}`));
  else ok(`${files.length} 个文件全部存在`);

  // 反向检查：源码文件是否都进了清单
  const should = ['./index.html', './manifest.webmanifest', ...walk('css', '.css'), ...walk('js', '.js'), ...walk('assets/icons', '')]
    .map((f) => (f.startsWith('.') ? f : './' + relative(ROOT, f).replace(/\\/g, '/')))
    .filter((f) => /\.(css|js|png|svg|html|webmanifest)$/.test(f));
  const notListed = should.filter((f) => !files.includes(f));
  if (notListed.length) notListed.forEach((f) => fail(`未列入预缓存：${f}`));
  else ok('所有静态资源都已列入');
}

/* ---------- 3. i18n 键 ---------- */
console.log('\n[3/4] 国际化键');
const failedBeforeI18n = failed;
const i18nSrc = readFileSync(join(ROOT, 'js/core/i18n.js'), 'utf8');
const zhBlock = i18nSrc.slice(i18nSrc.indexOf('const zh = {'), i18nSrc.indexOf('/* ====='));
const enBlock = i18nSrc.slice(i18nSrc.indexOf('const en = {'), i18nSrc.indexOf('const dicts'));
const keysOf = (block) => new Set([...block.matchAll(/^\s*'([\w.-]+)':/gm)].map((m) => m[1]));
const zhKeys = keysOf(zhBlock);
const enKeys = keysOf(enBlock);

for (const k of zhKeys) if (!enKeys.has(k)) fail(`英文缺少键：${k}`);
for (const k of enKeys) if (!zhKeys.has(k)) fail(`中文缺少键：${k}`);

const used = new Set();
for (const file of walk('js', '.js')) {
  const src = readFileSync(file, 'utf8');
  for (const m of src.matchAll(/\bt\(\s*'([\w.-]+)'/g)) used.add(m[1]);
  for (const m of src.matchAll(/data-i18n(?:-placeholder|-label)?="([\w.-]+)"/g)) used.add(m[1]);
  // 模板形式：t(`prefix.${x}`) 只校验前缀存在
  for (const m of src.matchAll(/\bt\(\s*`([\w.-]+)\$\{/g)) {
    const prefix = m[1];
    if (![...zhKeys].some((k) => k.startsWith(prefix))) fail(`未定义的键前缀：${prefix}（${relative(ROOT, file)}）`);
  }
}
for (const k of used) if (!zhKeys.has(k)) fail(`代码使用了未定义的键：${k}`);
if (failed === failedBeforeI18n) ok(`${zhKeys.size} 个键中英文齐全，${used.size} 个被引用`);

/* ---------- 4. 版本一致性 ---------- */
console.log('\n[4/4] 版本一致性');
const v1 = (readFileSync(join(ROOT, 'js/core/version.js'), 'utf8').match(/APP_VERSION = '([^']+)'/) || [])[1];
const v2 = JSON.parse(readFileSync(join(ROOT, 'version.json'), 'utf8')).version;
const v3 = (readFileSync(join(ROOT, 'sw.js'), 'utf8').match(/const VERSION = '([^']+)'/) || [])[1];
if (v1 && v1 === v2 && v2 === v3) ok(`版本一致：v${v1}`);
else fail(`版本不一致：version.js=${v1} version.json=${v2} sw.js=${v3}`);

console.log(failed ? `\n✗ 自检未通过（${failed} 个问题）\n` : '\n✓ 全部通过\n');
process.exit(failed ? 1 : 0);
