// =========================================================
// 轻提示 Toast
// =========================================================

import { el, html, raw } from '../core/dom.js';
import { icon } from './icons.js';

const MAX = 3;
const host = () => document.getElementById('layer-toast');

/**
 * toast('已保存', { type: 'ok' | 'error' | 'info', action: { label, onClick }, duration })
 */
export function toast(message, opts = {}) {
  const { type = 'ok', duration = 2600, action = null, iconName } = opts;
  const layer = host();
  if (!layer) return;

  const glyph = iconName || (type === 'error' ? 'alert' : type === 'info' ? 'info' : 'check');
  const node = el(
    html`<div class="toast toast--${type}">
      ${raw(icon(glyph))}
      <span>${message}</span>
      ${action ? raw(`<button type="button" class="toast__action">${action.label}</button>`) : ''}
    </div>`
  );

  if (action) {
    node.querySelector('.toast__action').addEventListener('click', () => {
      action.onClick();
      dismiss();
    });
  }

  // 最多同时保留三条
  while (layer.children.length >= MAX) layer.firstElementChild.remove();

  layer.appendChild(node);

  let timer = null;
  const dismiss = () => {
    if (!node.isConnected) return;
    clearTimeout(timer);
    node.classList.add('is-closing');
    setTimeout(() => node.remove(), 220);
  };

  timer = setTimeout(dismiss, duration);

  // 向上滑动可提前关闭
  let startY = null;
  node.addEventListener('pointerdown', (e) => {
    startY = e.clientY;
  });
  node.addEventListener('pointerup', (e) => {
    if (startY !== null && startY - e.clientY > 24) dismiss();
    startY = null;
  });

  return dismiss;
}
