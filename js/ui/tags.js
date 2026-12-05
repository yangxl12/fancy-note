// =========================================================
// 标签编辑器：回车 / 逗号添加，点击 × 移除
// =========================================================

import { el, html, esc } from '../core/dom.js';
import { icon } from './icons.js';
import { t } from '../core/i18n.js';

export const MAX_TAGS = 8;
const MAX_LEN = 16;

export function normalizeTag(str) {
  return String(str || '')
    .trim()
    .replace(/^#/, '')
    .replace(/[\s,，]+/g, ' ')
    .slice(0, MAX_LEN);
}

/**
 * createTagEditor(tags) → { el, getTags, setTags }
 */
export function createTagEditor(initial = []) {
  let tags = [...new Set(initial.map(normalizeTag).filter(Boolean))];

  const node = el(
    html`<div class="editor__tags">
      <span class="tag-group" data-role="list"></span>
      <input class="tag-input" type="text" maxlength="${MAX_LEN}" placeholder="${t('notes.tag.placeholder')}" aria-label="${t('notes.tag.add')}">
    </div>`
  );
  const list = node.querySelector('[data-role="list"]');
  const input = node.querySelector('input');

  function paint() {
    list.hidden = !tags.length;
    list.innerHTML = tags
      .map(
        (tag, i) =>
          `<span class="tag tag--removable">#${esc(tag)}` +
          `<button type="button" data-remove="${i}" aria-label="×">${icon('x')}</button></span>`
      )
      .join('');
    input.style.display = tags.length >= MAX_TAGS ? 'none' : '';
  }

  function addFromInput() {
    const value = normalizeTag(input.value);
    if (!value || tags.length >= MAX_TAGS) return;
    if (!tags.includes(value)) tags.push(value);
    input.value = '';
    paint();
  }

  node.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-remove]');
    if (!btn) return;
    tags.splice(Number(btn.dataset.remove), 1);
    paint();
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ',' || e.key === '，') {
      e.preventDefault();
      addFromInput();
    } else if (e.key === 'Backspace' && !input.value && tags.length) {
      tags.pop();
      paint();
    }
  });
  input.addEventListener('blur', addFromInput);

  paint();

  return {
    el: node,
    getTags: () => [...tags],
    setTags: (next) => {
      tags = [...new Set(next.map(normalizeTag).filter(Boolean))];
      paint();
    }
  };
}

/** 渲染只读标签组（安全转义） */
export function renderTags(tags = [], max = 3) {
  if (!tags.length) return '';
  const shown = tags.slice(0, max);
  const rest = tags.length - shown.length;
  return (
    shown.map((tag) => `<span class="tag">#${esc(tag)}</span>`).join('') +
    (rest > 0 ? `<span class="tag">+${rest}</span>` : '')
  );
}
