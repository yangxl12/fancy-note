// =========================================================
// Fancy Note · 浮光 —— 应用入口
// =========================================================

import { initTheme } from './core/theme.js';
import { initI18n, applyI18n, t } from './core/i18n.js';
import { hydrateIcons } from './ui/icons.js';
import { loadAll } from './core/repo.js';
import { db } from './core/db.js';
import { initPWA, applyUpdate } from './core/pwa.js';
import { listen } from './core/store.js';
import { $, $$, afterPaint } from './core/dom.js';
import { haptic } from './core/haptics.js';
import { toast } from './ui/toast.js';
import { closeTopSheet, hasOpenSheet } from './ui/sheet.js';
import { mountTodos } from './features/todos.js';
import { mountNotes } from './features/notes.js';
import { mountQuotes } from './features/quotes.js';
import { mountSettings, applyPrefs } from './features/settings.js';
import { refreshThemeIcons } from './ui/view.js';

const TABS = ['tasks', 'notes', 'daily', 'me'];
const views = {};
const controllers = {};
let current = 'tasks';

/* ---------------- 路由 ---------------- */

function switchTab(name, { push = true } = {}) {
  if (!TABS.includes(name)) name = 'tasks';
  if (name === current) return;

  const prevEl = views[current];
  const nextEl = views[name];
  prevEl.classList.remove('is-active');
  prevEl.classList.add('is-leaving');
  setTimeout(() => prevEl.classList.remove('is-leaving'), 320);
  nextEl.classList.add('is-active');
  current = name;

  document.documentElement.style.setProperty('--tab-index', TABS.indexOf(name));
  $$('.tab').forEach((btn) => {
    const on = btn.dataset.tab === name;
    btn.classList.toggle('is-active', on);
    if (on) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
  });

  if (push) {
    try {
      history.pushState({ tab: name }, '', `#/${name}`);
    } catch (e) {
      /* ignore */
    }
  }
  haptic('light');
}

function tabFromHash() {
  const h = (location.hash || '').replace(/^#\/?/, '');
  return TABS.includes(h) ? h : 'tasks';
}

/* ---------------- 返回键关闭抽屉 ---------------- */

function setupBackGuard() {
  const layer = $('#layer-sheet');
  let guard = false;
  let fromBack = false;

  new MutationObserver(() => {
    const any = layer.children.length > 0;
    if (any && !guard) {
      try {
        history.pushState({ fnSheet: 1 }, '');
      } catch (e) {
        /* ignore */
      }
      guard = true;
    } else if (!any && guard && !fromBack) {
      guard = false;
      history.back();
    }
    if (!any) fromBack = false;
  }).observe(layer, { childList: true });

  window.addEventListener('popstate', () => {
    if (hasOpenSheet()) {
      fromBack = true;
      guard = false;
      closeTopSheet();
      return;
    }
    guard = false;
    const name = tabFromHash();
    if (name !== current) switchTab(name, { push: false });
  });
}

/* ---------------- 启动 ---------------- */

async function boot() {
  initTheme();
  applyPrefs();
  initI18n();
  hydrateIcons();

  TABS.forEach((name) => (views[name] = $(`#view-${name}`)));

  // Tab 导航
  $('#tabbar').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-tab]');
    if (btn) switchTab(btn.dataset.tab);
  });

  // 数据
  await loadAll();

  controllers.tasks = mountTodos(views.tasks);
  controllers.notes = mountNotes(views.notes);
  controllers.daily = mountQuotes(views.daily);
  controllers.me = mountSettings(views.me);

  // 初始页签
  current = tabFromHash();
  TABS.forEach((name) => views[name].classList.toggle('is-active', name === current));
  document.documentElement.style.setProperty('--tab-index', TABS.indexOf(current));
  $$('.tab').forEach((btn) => btn.classList.toggle('is-active', btn.dataset.tab === current));
  applyI18n();

  // 快捷方式 ?action=new-task / new-note / daily
  const url = new URL(location.href);
  const action = url.searchParams.get('action');
  if (action) {
    if (action === 'new-task') {
      switchTab('tasks');
      setTimeout(() => controllers.tasks.openNew(), 260);
    } else if (action === 'new-note') {
      switchTab('notes');
      setTimeout(() => controllers.notes.openNew(), 260);
    } else if (action === 'daily') {
      switchTab('daily');
    }
  }
  // 更新后带上的缓存穿透参数：清理掉，保持地址干净
  if (url.searchParams.has('__v') || url.searchParams.has('action')) {
    url.searchParams.delete('__v');
    url.searchParams.delete('action');
    history.replaceState(history.state, '', url.pathname + (url.search ? `?${url.searchParams}` : '') + url.hash);
  }

  // 尽量让浏览器别清理我们的数据
  db.persist();

  // 离线 / 联网提示
  listen('net:offline', () => toast(t('pwa.offline'), { type: 'info', iconName: 'cloud-off', duration: 3200 }));
  listen('net:online', () => toast(t('pwa.online'), { duration: 1800 }));

  // 发现新版本
  listen('pwa:update-ready', () => {
    toast(t('pwa.updateReady'), {
      type: 'info',
      iconName: 'download',
      duration: 9000,
      action: { label: t('pwa.updateAction'), onClick: () => applyUpdate() }
    });
  });

  listen('lang:changed', () => {
    applyI18n();
    document.title = t('app.full');
  });

  setupBackGuard();

  // 启动遮罩退场
  await afterPaint();
  const bootEl = $('#boot');
  if (bootEl) {
    bootEl.classList.add('is-done');
    setTimeout(() => bootEl.remove(), 700);
  }

  // 主题切换后刷新图标
  listen('theme:changed', () => refreshThemeIcons());

  // 注册 Service Worker（不阻塞首屏）
  initPWA().then((res) => {
    if (!res.supported) console.info('[pwa] 离线缓存不可用');
  });

  document.documentElement.dataset.ready = '1';
}

boot().catch((err) => {
  console.error('[boot] 启动失败：', err);
  const bootEl = $('#boot');
  if (bootEl) bootEl.classList.add('is-done');
  toast('启动失败，请刷新重试', { type: 'error', duration: 6000 });
});

window.addEventListener('error', (e) => console.error('[error]', e.error || e.message));
window.addEventListener('unhandledrejection', (e) => console.error('[rejection]', e.reason));
