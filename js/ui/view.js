// =========================================================
// 视图骨架：大标题 Hero、滚动进度、主题按钮
// =========================================================

import { el, html, raw, rafThrottle } from '../core/dom.js';
import { clamp } from '../core/utils.js';
import { icon } from './icons.js';
import { t } from '../core/i18n.js';
import { cycleTheme, getTheme } from '../core/theme.js';

/**
 * hero({ title, eyebrow, sub, actions })
 * actions: [{ act, icon, label, onClick, active }]
 */
export function createHero(opts = {}) {
  const { title, eyebrow = '', sub = '', actions = [] } = opts;
  const node = el(
    html`<header class="hero">
      <div class="hero__bar">
        <span class="hero__compact">${title}</span>
        <span class="hero__spacer"></span>
        <div class="hero__actions">
          ${raw(
            actions
              .map(
                (a) =>
                  `<button type="button" class="iconbtn${a.active ? ' is-on' : ''}" data-act="${a.act}" aria-label="${a.label}">${icon(a.icon)}</button>`
              )
              .join('')
          )}
        </div>
      </div>
      <div class="hero__head">
        ${eyebrow ? html`<div class="hero__eyebrow eyebrow">${eyebrow}</div>` : ''}
        <h1 class="hero__title">${title}</h1>
        ${sub ? html`<p class="hero__sub">${sub}</p>` : ''}
      </div>
    </header>`
  );

  const bar = node.querySelector('.hero__actions');
  bar.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const action = actions.find((a) => a.act === btn.dataset.act);
    if (action && action.onClick) action.onClick(e, btn);
  });

  return {
    el: node,
    setTitle: (v) => {
      node.querySelector('.hero__title').textContent = v;
      node.querySelector('.hero__compact').textContent = v;
    },
    setEyebrow: (v) => {
      const eb = node.querySelector('.hero__eyebrow');
      if (eb) eb.textContent = v;
    },
    setSub: (v) => {
      const s = node.querySelector('.hero__sub');
      if (s) s.textContent = v;
    },
    actionButton: (act) => node.querySelector(`[data-act="${act}"]`)
  };
}

/** 主题切换按钮（放进 hero 的 actions） */
export function themeAction() {
  const btn = {
    act: 'theme',
    icon: getTheme() === 'dark' ? 'moon' : 'sun',
    label: t('me.theme'),
    onClick: (e, node) => {
      const rect = node.getBoundingClientRect();
      cycleTheme({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
      btn.icon = getTheme() === 'dark' ? 'moon' : 'sun';
      refreshThemeIcons();
    }
  };
  return btn;
}

/** 主题变化后刷新所有主题按钮的图标（只作用于标题栏里的按钮） */
export function refreshThemeIcons() {
  const glyph = getTheme() === 'dark' ? 'moon' : 'sun';
  document.querySelectorAll('.hero__actions [data-act="theme"]').forEach((node) => {
    node.innerHTML = icon(glyph);
  });
}

/** 让视图的滚动位置驱动大标题收缩 */
export function bindHeroScroll(view) {
  const apply = rafThrottle(() => {
    const p = clamp(view.scrollTop / 52, 0, 1);
    view.style.setProperty('--hero-progress', p.toFixed(3));
  });
  view.addEventListener('scroll', apply, { passive: true });
  apply();
  return apply;
}

/** 视图内按钮的按压触感 */
export function attachPressHaptics(root, haptic) {
  root.addEventListener(
    'pointerdown',
    (e) => {
      if (e.target.closest('button, .chip, .note, .todo__body, .row')) haptic('light');
    },
    { passive: true }
  );
}
