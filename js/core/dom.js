// =========================================================
// DOM 工具：安全模板、事件委托、动画辅助
// =========================================================

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const RAW = Symbol('raw');

/** 标记一段已经安全的 HTML，插值时不再转义 */
export function raw(str) {
  return { [RAW]: String(str) };
}

export function isRaw(v) {
  return v && typeof v === 'object' && RAW in v;
}

/** html`` 的返回值：字符串对象，嵌套进另一个模板时不再被转义 */
class SafeHTML extends String {}

/** HTML 转义，所有用户内容进入模板前必须经过 */
export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmt(v) {
  if (v === null || v === undefined || v === false) return '';
  if (v instanceof SafeHTML) return v.toString();
  if (isRaw(v)) return v[RAW];
  if (Array.isArray(v)) return v.map(fmt).join('');
  return esc(v);
}

/** 带自动转义的模板字符串（可安全嵌套） */
export function html(strings, ...values) {
  let out = strings[0];
  for (let i = 0; i < values.length; i++) out += fmt(values[i]) + strings[i + 1];
  return new SafeHTML(out);
}

/** HTML 字符串 → DocumentFragment */
export function frag(markup) {
  const t = document.createElement('template');
  t.innerHTML = markup.trim();
  return t.content;
}

/** HTML 字符串 → 元素 */
export function el(markup) {
  return frag(markup).firstElementChild;
}

/** 事件委托：on(root, 'click', '[data-act="x"]', (e, target) => {}) */
export function on(root, type, selector, handler, options) {
  const fn = (e) => {
    const target = e.target instanceof Element ? e.target.closest(selector) : null;
    if (target && root.contains(target)) handler(e, target);
  };
  root.addEventListener(type, fn, options);
  return () => root.removeEventListener(type, fn, options);
}

/** 事件委托（data-act 属性简写） */
export function onAct(root, type, map) {
  return on(root, type, '[data-act]', (e, target) => {
    const fn = map[target.dataset.act];
    if (fn) fn(e, target);
  });
}

export const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** 等两帧，确保浏览器已应用初始状态再触发过渡 */
export async function afterPaint() {
  await nextFrame();
  await nextFrame();
}

/** 播放离场动画后移除节点 */
export function animateOut(node, cls = 'leave', ms = 300) {
  if (!node || !node.parentNode) return Promise.resolve();
  node.style.maxHeight = node.offsetHeight + 'px';
  node.style.overflow = 'hidden';
  node.classList.add(cls);
  return sleep(ms).then(() => {
    node.remove();
  });
}

/** 设置 CSS 变量 */
export function setVar(node, name, value) {
  if (node) node.style.setProperty(name, value);
}

/** rAF 节流：同一帧内只执行一次 */
export function rafThrottle(fn) {
  let ticking = false;
  let lastArgs = null;
  return (...args) => {
    lastArgs = args;
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      fn(...lastArgs);
    });
  };
}

/** 键盘可访问：让非 button 元素响应 Enter / Space */
export function pressable(node, handler) {
  node.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handler(e);
    }
  });
}

/** 焦点管理：记录并恢复焦点 */
const focusStack = [];
export function trapFocus(container) {
  const prev = document.activeElement;
  focusStack.push(prev);
  const focusable = () =>
    $$(
      'button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), select, [tabindex]:not([tabindex="-1"])',
      container
    ).filter((n) => n.offsetParent !== null);
  const first = focusable()[0];
  if (first) first.focus({ preventScroll: true });
  const onKey = (e) => {
    if (e.key !== 'Tab') return;
    const list = focusable();
    if (!list.length) return;
    const idx = list.indexOf(document.activeElement);
    if (e.shiftKey && (idx <= 0)) {
      e.preventDefault();
      list[list.length - 1].focus();
    } else if (!e.shiftKey && idx === list.length - 1) {
      e.preventDefault();
      list[0].focus();
    }
  };
  container.addEventListener('keydown', onKey);
  return () => {
    container.removeEventListener('keydown', onKey);
    const p = focusStack.pop();
    if (p && p.focus) p.focus({ preventScroll: true });
  };
}
