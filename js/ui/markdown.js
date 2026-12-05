// =========================================================
// 轻量 Markdown 渲染（先转义再转换，绝不执行原始 HTML）
// =========================================================

import { esc } from '../core/dom.js';

function inline(text) {
  let out = '';
  const re = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\*[^*\n]+\*)|(~~[^~]+~~)|(\[[^\]]+\]\([^)\s]+\))/g;
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    out += esc(text.slice(last, m.index));
    const tok = m[0];
    if (tok[0] === '`') {
      out += `<code>${esc(tok.slice(1, -1))}</code>`;
    } else if (tok.startsWith('**')) {
      out += `<strong>${inline(tok.slice(2, -2))}</strong>`;
    } else if (tok.startsWith('*')) {
      out += `<em>${inline(tok.slice(1, -1))}</em>`;
    } else if (tok.startsWith('~~')) {
      out += `<del>${inline(tok.slice(2, -2))}</del>`;
    } else {
      const parts = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(tok);
      const url = parts ? parts[2] : '';
      if (/^https?:\/\//i.test(url)) {
        out += `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${inline(parts[1])}</a>`;
      } else {
        out += esc(parts ? parts[1] : tok);
      }
    }
    last = m.index + tok.length;
  }
  out += esc(text.slice(last));
  return out;
}

function isListItem(line) {
  return /^\s*([-*+]|\d+[.)])\s+/.test(line);
}

/** 把 Markdown 文本渲染为安全的 HTML */
export function renderMarkdown(src) {
  if (!src) return '';
  const lines = String(src).replace(/\r\n?/g, '\n').split('\n');
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // 空行
    if (!line.trim()) {
      i++;
      continue;
    }

    // 代码块
    if (/^```/.test(line.trim())) {
      const buf = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i].trim())) {
        buf.push(lines[i]);
        i++;
      }
      i++;
      out.push(`<pre><code>${esc(buf.join('\n'))}</code></pre>`);
      continue;
    }

    // 标题
    const h = /^(#{1,3})\s+(.+)$/.exec(line);
    if (h) {
      const level = h[1].length;
      out.push(`<h${level}>${inline(h[2].trim())}</h${level}>`);
      i++;
      continue;
    }

    // 分割线
    if (/^\s*([-*_])\s*\1\s*\1[\s\S]*$/.test(line) && /^[\s\-*_]+$/.test(line)) {
      out.push('<hr>');
      i++;
      continue;
    }

    // 引用
    if (/^\s*>\s?/.test(line)) {
      const buf = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        buf.push(lines[i].replace(/^\s*>\s?/, ''));
        i++;
      }
      out.push(`<blockquote>${buf.map(inline).join('<br>')}</blockquote>`);
      continue;
    }

    // 列表
    if (isListItem(line)) {
      const ordered = /^\s*\d+[.)]\s+/.test(line);
      const items = [];
      while (i < lines.length && isListItem(lines[i])) {
        const item = lines[i].replace(/^\s*([-*+]|\d+[.)])\s+/, '');
        const task = /^\[([ xX])\]\s+(.*)$/.exec(item);
        if (task) {
          const checked = task[1].toLowerCase() === 'x';
          items.push(
            `<li><span class="md-check${checked ? ' is-on' : ''}">${checked ? '✓' : ''}</span>${inline(task[2])}</li>`
          );
        } else {
          items.push(`<li>${inline(item)}</li>`);
        }
        i++;
      }
      out.push(`<${ordered ? 'ol' : 'ul'}>${items.join('')}</${ordered ? 'ol' : 'ul'}>`);
      continue;
    }

    // 段落
    const buf = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,3}\s|```|\s*>)/.test(lines[i]) &&
      !isListItem(lines[i])
    ) {
      buf.push(lines[i]);
      i++;
    }
    out.push(`<p>${buf.map(inline).join('<br>')}</p>`);
  }

  return out.join('');
}

/** 纯文本版（用于复制、摘要） */
export function stripMarkdown(src) {
  return String(src || '')
    .replace(/```[\s\S]*?```/g, (m) => m.replace(/```\w*\n?/g, ''))
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/~~([^~]+)~~/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '· ')
    .trim();
}
