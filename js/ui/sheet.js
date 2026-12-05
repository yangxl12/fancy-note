// =========================================================
// 底部抽屉 Sheet：支持下滑关闭、Esc、焦点管理
// =========================================================

import { el, html, raw, trapFocus } from '../core/dom.js';
import { icon } from './icons.js';
import { t } from '../core/i18n.js';

const stack = [];
const layer = () => document.getElementById('layer-sheet');

let scrollLocks = 0;
function lockScroll() {
  if (scrollLocks++ === 0) document.body.style.overflow = 'hidden';
}
function unlockScroll() {
  if (--scrollLocks <= 0) {
    scrollLocks = 0;
    document.body.style.overflow = '';
  }
}

/**
 * openSheet({ title, body, footer, tall, onClose, closeLabel, actions })
 * body / footer 可为 HTML 字符串或元素；返回控制器 { el, body, foot, close, setBody, setTitle }
 */
export function openSheet(opts = {}) {
  const {
    title = '',
    body = '',
    footer = '',
    tall = false,
    onClose,
    dismissible = true,
    className = '',
    headActions = ''
  } = opts;

  const scrim = el('<div class="scrim"></div>');
  const sheet = el(
    html`<div class="sheet ${tall ? 'sheet--tall' : ''} ${className}" role="dialog" aria-modal="true">
      <div class="sheet__handle"></div>
      <div class="sheet__head">
        <h2 class="sheet__title">${title}</h2>
        ${raw(headActions)}
        <button type="button" class="iconbtn" data-sheet-close aria-label="${t('common.close')}">
          ${raw(icon('x'))}
        </button>
      </div>
      <div class="sheet__body"></div>
      <div class="sheet__foot" hidden></div>
    </div>`
  );

  const bodyEl = sheet.querySelector('.sheet__body');
  const footEl = sheet.querySelector('.sheet__foot');
  const titleEl = sheet.querySelector('.sheet__title');

  const mount = (target, content) => {
    if (content === null || content === undefined || content === '') {
      target.hidden = true;
      target.innerHTML = '';
      return;
    }
    target.hidden = false;
    if (typeof content === 'string' || content instanceof String) target.innerHTML = String(content);
    else {
      target.innerHTML = '';
      target.appendChild(content);
    }
  };
  mount(bodyEl, body);
  mount(footEl, footer);
  if (!footer) footEl.remove();

  let closed = false;
  let releaseFocus = null;

  const controller = {
    el: sheet,
    body: bodyEl,
    foot: footEl,
    setTitle: (v) => (titleEl.textContent = v),
    setBody: (c) => mount(bodyEl, c),
    setFooter: (c) => {
      if (!footEl.isConnected) return;
      mount(footEl, c);
    },
    close: (silent = false) => close(silent)
  };

  function close(silent = false) {
    if (closed) return;
    closed = true;
    const idx = stack.indexOf(controller);
    if (idx >= 0) stack.splice(idx, 1);
    document.removeEventListener('keydown', onKey);

    scrim.classList.add('is-closing');
    sheet.classList.add('is-closing');
    sheet.style.transform = '';
    if (releaseFocus) releaseFocus();
    setTimeout(() => {
      scrim.remove();
      sheet.remove();
      unlockScroll();
    }, 280);
    if (!silent && onClose) onClose();
  }

  // 点击遮罩或关闭按钮
  scrim.addEventListener('click', () => dismissible && close());
  sheet.querySelector('[data-sheet-close]').addEventListener('click', () => close());

  // Esc 关闭最上层
  const onKey = (e) => {
    if (e.key === 'Escape' && stack[stack.length - 1] === controller) {
      if (dismissible) close();
    }
  };
  document.addEventListener('keydown', onKey);

  // 下滑关闭（仅移动端形态：从头部或把手上拖）
  let dragging = false;
  let startY = 0;
  let delta = 0;
  const dragZone = sheet.querySelector('.sheet__head');
  const canDrag = () => window.matchMedia('(max-width: 759px)').matches;

  dragZone.addEventListener('pointerdown', (e) => {
    if (!canDrag() || !dismissible) return;
    if (e.target.closest('button')) return;
    dragging = true;
    startY = e.clientY;
    delta = 0;
    sheet.style.transition = 'none';
    sheet.style.animation = 'none';
    dragZone.setPointerCapture?.(e.pointerId);
  });

  dragZone.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    delta = Math.max(0, e.clientY - startY);
    const damp = delta < 60 ? delta : 60 + (delta - 60) * 0.6;
    sheet.style.transform = `translate3d(0, ${damp}px, 0)`;
  });

  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    sheet.style.transition = '';
    if (delta > 96) {
      close();
    } else {
      sheet.style.transform = '';
      sheet.style.animation = '';
    }
  };
  dragZone.addEventListener('pointerup', endDrag);
  dragZone.addEventListener('pointercancel', endDrag);

  lockScroll();
  layer().append(scrim, sheet);
  stack.push(controller);

  // 入场后再做焦点管理，避免打断入场动画
  requestAnimationFrame(() => {
    releaseFocus = trapFocus(sheet);
  });

  return controller;
}

export function closeTopSheet() {
  const top = stack[stack.length - 1];
  if (top) top.close();
  return !!top;
}

export function hasOpenSheet() {
  return stack.length > 0;
}
