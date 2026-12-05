// =========================================================
// 空状态：线性插画 + 文案 + 可选行动按钮
// =========================================================

import { el, html, raw } from '../core/dom.js';
import { icon } from './icons.js';

const A = 'fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"';

const ART = {
  // 空清单：三行待办 + 一枚浮动的对勾
  tasks: `<svg viewBox="0 0 128 128" ${A}>
    <rect x="26" y="22" width="76" height="84" rx="14" opacity=".55"/>
    <circle cx="44" cy="46" r="5"/><path d="M58 46h28"/>
    <circle cx="44" cy="64" r="5"/><path d="M58 64h20"/>
    <circle cx="44" cy="82" r="5" stroke-dasharray="2 4"/><path d="M58 82h12" stroke-dasharray="2 4"/>
    <g class="float accent"><circle cx="92" cy="92" r="17" fill="var(--surface)" stroke="currentColor" stroke-width="1.8"/>
    <path d="M84.5 92.5l5 5 10-11" stroke-width="2.2"/></g>
  </svg>`,

  // 空笔记：折角纸张 + 浮动的笔
  notes: `<svg viewBox="0 0 128 128" ${A}>
    <path d="M32 20h46l20 20v62a10 10 0 0 1-10 10H32a10 10 0 0 1-10-10V30a10 10 0 0 1 10-10z" opacity=".55"/>
    <path d="M78 20v20h20"/>
    <path d="M36 56h34M36 70h44M36 84h26"/>
    <g class="float accent"><path d="M92 96l2.5-10L112 68.5a5 5 0 0 1 7 7L101.5 93z" fill="var(--surface)" stroke="currentColor" stroke-width="1.8"/>
    <path d="M107 73.5l7 7"/></g>
  </svg>`,

  // 搜索无结果
  search: `<svg viewBox="0 0 128 128" ${A}>
    <circle cx="58" cy="58" r="30" opacity=".55"/>
    <path d="M80 80l24 24" stroke-width="2.4" opacity=".55"/>
    <path d="M46 58h24" opacity=".7"/>
    <g class="float accent"><path d="M96 30c.5 4.4 2.6 6.5 8 7-5.4.5-7.5 2.6-8 8-.5-5.4-2.6-7.5-8-8 5.4-.5 7.5-2.6 8-7z" stroke-width="1.8"/></g>
  </svg>`,

  // 无收藏
  star: `<svg viewBox="0 0 128 128" ${A}>
    <path d="M64 26l11.5 23.3 25.7 3.7-18.6 18.1 4.4 25.6L64 84.2 41 96.7l4.4-25.6L26.8 53l25.7-3.7z" opacity=".55"/>
    <g class="float accent"><path d="M100 24c.4 3.6 2.2 5.4 7 6-4.8.6-6.6 2.4-7 7-.4-4.6-2.2-6.4-7-7 4.8-.6 6.6-2.4 7-6z" stroke-width="1.8"/></g>
    <g class="float-slow accent"><circle cx="26" cy="96" r="3" stroke-width="1.8"/></g>
  </svg>`,

  // 回收站
  trash: `<svg viewBox="0 0 128 128" ${A}>
    <path d="M30 38h68" opacity=".55"/>
    <path d="M50 38V28h28v10" opacity=".55"/>
    <path d="M38 38l4 58a10 10 0 0 0 10 9h24a10 10 0 0 0 10-9l4-58" opacity=".55"/>
    <path d="M54 54v30M74 54v30" stroke-dasharray="3 6" opacity=".6"/>
    <g class="float accent"><path d="M96 22c.4 3 1.8 4.4 6 5-4.2.6-5.6 2-6 6-.4-4-1.8-5.4-6-6 4.2-.6 5.6-2 6-5z" stroke-width="1.8"/></g>
  </svg>`,

  // 归档箱
  archive: `<svg viewBox="0 0 128 128" ${A}>
    <rect x="24" y="30" width="80" height="20" rx="6" opacity=".55"/>
    <path d="M30 50v42a10 10 0 0 0 10 10h48a10 10 0 0 0 10-10V50" opacity=".55"/>
    <path d="M52 68h24"/>
    <g class="float accent"><path d="M64 14v14M57 21l7-7 7 7" stroke-width="1.8"/></g>
  </svg>`,

  // 通用收件箱
  inbox: `<svg viewBox="0 0 128 128" ${A}>
    <path d="M24 70l9-32a10 10 0 0 1 9.6-7.3h42.8A10 10 0 0 1 95 38l9 32v20a10 10 0 0 1-10 10H34a10 10 0 0 1-10-10z" opacity=".55"/>
    <path d="M24 70h24l4 10h24l4-10h24"/>
    <g class="float accent"><rect x="52" y="14" width="24" height="30" rx="5" fill="var(--surface)" stroke="currentColor" stroke-width="1.8"/>
    <path d="M58 24h12M58 31h8" stroke-width="1.8"/></g>
  </svg>`
};

/**
 * emptyState({ art, title, desc, action, onAction, iconName })
 */
export function emptyState(opts = {}) {
  const { art = 'inbox', title = '', desc = '', action = '', onAction, iconName = 'plus' } = opts;
  const node = el(
    html`<div class="empty">
      <div class="empty__art">${raw(ART[art] || ART.inbox)}</div>
      <h3 class="empty__title">${title}</h3>
      ${desc ? html`<p class="empty__desc">${desc}</p>` : ''}
      ${action ? html`<button type="button" class="btn btn--soft" data-empty-action>${raw(icon(iconName))}<span>${action}</span></button>` : ''}
    </div>`
  );
  if (action && onAction) {
    node.querySelector('[data-empty-action]').addEventListener('click', onAction);
  }
  return node;
}

export const emptyArt = ART;
