#!/usr/bin/env node
// =========================================================
// 生成 PWA 图标（纯 Node，无第三方依赖）
// 用法：node scripts/gen-icons.mjs
// 产物：assets/icons/{icon-192,icon-512,icon-maskable-512,apple-touch-icon}.png + favicon.svg
// =========================================================

import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'assets', 'icons');

/* ---------------- PNG 编码 ---------------- */

const SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typed = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typed), 0);
  return Buffer.concat([len, typed, crc]);
}

function encodePNG(width, height, rgba) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter: none
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    SIG,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

/* ---------------- 绘制（距离场 + 抗锯齿） ---------------- */

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const cov = (d) => clamp01(0.5 - d); // d 为像素单位的带符号距离

function sdRoundRect(px, py, hw, hh, r) {
  const qx = Math.abs(px) - hw + r;
  const qy = Math.abs(py) - hh + r;
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  const inside = Math.min(Math.max(qx, qy), 0);
  return outside + inside - r;
}

const hex = (h) => [
  parseInt(h.slice(1, 3), 16),
  parseInt(h.slice(3, 5), 16),
  parseInt(h.slice(5, 7), 16)
];

const INK_A = hex('#22222A');
const INK_B = hex('#0B0B0E');
const PAPER = hex('#F7F5F0');
const ACCENT = hex('#E5482D');
const LINE = hex('#15151A');

/**
 * @param {number} size 像素边长
 * @param {{maskable?: boolean, bleed?: boolean}} opts
 */
function renderIcon(size, opts = {}) {
  const { maskable = false, bleed = false } = opts;
  const buf = Buffer.alloc(size * size * 4);
  const contentScale = maskable ? 0.72 : 1;
  const corner = bleed ? 0 : 0.225; // 圆角比例
  const theta = (-9 * Math.PI) / 180; // 纸张倾斜角
  const cos = Math.cos(theta);
  const sin = Math.sin(theta);

  const page = { cx: -0.055, cy: 0.02, hw: 0.2, hh: 0.262, r: 0.05 };
  const dot = { cx: 0.2, cy: -0.2, r: 0.108 };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size - 0.5;
      const v = (y + 0.5) / size - 0.5;

      // 背景：墨色渐变
      const dBg = sdRoundRect(u, v, 0.5, 0.5, corner) * size;
      const aBg = cov(dBg);
      const g = clamp01((u + v + 1) / 2);
      let r = INK_A[0] + (INK_B[0] - INK_A[0]) * g;
      let gr = INK_A[1] + (INK_B[1] - INK_A[1]) * g;
      let b = INK_A[2] + (INK_B[2] - INK_A[2]) * g;

      // 内容坐标（maskable 时整体缩小到安全区）
      const cu = u / contentScale;
      const cv = v / contentScale;

      // 纸张（旋转的圆角矩形）
      const dx = cu - page.cx;
      const dy = cv - page.cy;
      const lx = dx * cos + dy * sin;
      const ly = -dx * sin + dy * cos;
      const dPage = sdRoundRect(lx, ly, page.hw, page.hh, page.r) * size * contentScale;
      const aPage = cov(dPage);
      r = r + (PAPER[0] - r) * aPage;
      gr = gr + (PAPER[1] - gr) * aPage;
      b = b + (PAPER[2] - b) * aPage;

      // 纸上的两行"文字"
      for (const [ly0, hw] of [
        [-0.085, 0.115],
        [0.015, 0.075]
      ]) {
        const dLine =
          sdRoundRect(lx, ly - ly0, hw, 0.017, 0.017) * size * contentScale;
        const aLine = cov(dLine) * 0.16 * aPage;
        r = r + (LINE[0] - r) * aLine;
        gr = gr + (LINE[1] - gr) * aLine;
        b = b + (LINE[2] - b) * aLine;
      }

      // 朱砂圆点
      const dDot = (Math.hypot(cu - dot.cx, cv - dot.cy) - dot.r) * size * contentScale;
      const aDot = cov(dDot);
      r = r + (ACCENT[0] - r) * aDot;
      gr = gr + (ACCENT[1] - gr) * aDot;
      b = b + (ACCENT[2] - b) * aDot;

      const i = (y * size + x) * 4;
      buf[i] = Math.round(clamp01(r / 255) * 255);
      buf[i + 1] = Math.round(clamp01(gr / 255) * 255);
      buf[i + 2] = Math.round(clamp01(b / 255) * 255);
      buf[i + 3] = Math.round(aBg * 255);
    }
  }
  return encodePNG(size, size, buf);
}

/* ---------------- SVG ---------------- */

const faviconSVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="ink" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#22222A"/>
      <stop offset="1" stop-color="#0B0B0E"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="115" fill="url(#ink)"/>
  <g transform="rotate(-9 228 266)">
    <rect x="126" y="132" width="205" height="268" rx="26" fill="#F7F5F0"/>
    <rect x="160" y="212" width="118" height="17" rx="8.5" fill="#15151A" opacity=".16"/>
    <rect x="160" y="272" width="77" height="17" rx="8.5" fill="#15151A" opacity=".16"/>
  </g>
  <circle cx="358" cy="154" r="55" fill="#E5482D"/>
</svg>
`;

/* ---------------- 输出 ---------------- */

mkdirSync(OUT, { recursive: true });

const jobs = [
  ['icon-512.png', 512, {}],
  ['icon-192.png', 192, {}],
  ['icon-maskable-512.png', 512, { maskable: true, bleed: true }],
  ['apple-touch-icon.png', 180, { bleed: true }]
];

for (const [name, size, opts] of jobs) {
  const png = renderIcon(size, opts);
  writeFileSync(join(OUT, name), png);
  console.log(`[icons] ${name} (${size}×${size}) ${(png.length / 1024).toFixed(1)} KB`);
}

writeFileSync(join(OUT, 'favicon.svg'), faviconSVG, 'utf8');
console.log('[icons] favicon.svg');
