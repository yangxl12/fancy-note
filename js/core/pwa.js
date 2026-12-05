// =========================================================
// PWA：Service Worker 注册、版本检测与更新、安装、联网状态
// =========================================================

import { APP_VERSION } from './version.js';
import { emit } from './store.js';

const SW_URL = './sw.js';
const LAST_CHECK_KEY = 'fn.update.lastChecked';
const CACHE_PREFIX = 'fancy-note';

let registration = null;
let deferredPrompt = null;

/* ---------------- 注册 ---------------- */

export async function initPWA() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    emit('pwa:installable');
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    emit('pwa:installed');
  });
  window.addEventListener('online', () => emit('net:online'));
  window.addEventListener('offline', () => emit('net:offline'));

  if (!('serviceWorker' in navigator)) return { supported: false };

  try {
    registration = await navigator.serviceWorker.register(SW_URL, {
      scope: './',
      updateViaCache: 'none'
    });
  } catch (err) {
    console.warn('[pwa] Service Worker 注册失败：', err);
    return { supported: false, error: err };
  }

  const track = (worker) => {
    if (!worker) return;
    worker.addEventListener('statechange', () => {
      if (worker.state === 'installed' && navigator.serviceWorker.controller) {
        emit('pwa:update-ready');
      }
    });
  };

  if (registration.waiting) emit('pwa:update-ready');
  track(registration.installing);
  registration.addEventListener('updatefound', () => track(registration.installing));

  // 回到前台时顺带检查一次（间隔 ≥ 30 分钟）
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    const last = Number(localStorage.getItem(LAST_CHECK_KEY) || 0);
    if (Date.now() - last > 30 * 60 * 1000) {
      registration.update().catch(() => {});
      localStorage.setItem(LAST_CHECK_KEY, String(Date.now()));
    }
  });

  return { supported: true, registration };
}

/* ---------------- 版本检测 ---------------- */

/**
 * checkForUpdate() → { status: 'latest' | 'update' | 'offline' | 'error', local, remote, notes, swReady }
 * 远端版本来自 version.json（带时间戳绕开 CDN 缓存）。
 */
export async function checkForUpdate() {
  const local = APP_VERSION;
  let remote = null;

  try {
    const res = await fetch(`./version.json?__t=${Date.now()}`, {
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache', Pragma: 'no-cache' }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    remote = await res.json();
  } catch (err) {
    return {
      status: navigator.onLine ? 'error' : 'offline',
      local,
      remote: null,
      error: String((err && err.message) || err)
    };
  }

  try {
    localStorage.setItem(LAST_CHECK_KEY, String(Date.now()));
  } catch (e) {
    /* ignore */
  }

  const remoteVersion = remote && typeof remote.version === 'string' ? remote.version : null;
  let swReady = false;
  if (registration) {
    try {
      await registration.update();
    } catch (e) {
      /* 离线或被拦截时忽略 */
    }
    swReady = !!(registration.waiting || registration.installing);
  }

  if (remoteVersion && remoteVersion !== local) {
    return { status: 'update', local, remote: remoteVersion, notes: remote.notes || '', swReady };
  }
  if (registration && registration.waiting) {
    return { status: 'update', local, remote: remoteVersion || local, notes: '', swReady: true };
  }
  return { status: 'latest', local, remote: remoteVersion || local, notes: remote.notes || '', swReady };
}

/** 应用更新：让等待中的新 SW 接管，然后整页重载 */
export async function applyUpdate() {
  const reg = registration || (await navigator.serviceWorker.getRegistration());
  const waiting = reg && reg.waiting;

  if (waiting) {
    await new Promise((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        resolve();
      };
      navigator.serviceWorker.addEventListener('controllerchange', done, { once: true });
      waiting.postMessage({ type: 'SKIP_WAITING' });
      setTimeout(done, 2500);
    });
  } else {
    // 没有等待中的 SW：清掉旧版本缓存后重载
    try {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith(CACHE_PREFIX)).map((k) => caches.delete(k)));
    } catch (e) {
      /* ignore */
    }
  }

  const url = new URL(location.href);
  url.searchParams.set('__v', String(Date.now()));
  location.replace(url.toString());
}

export function lastChecked() {
  try {
    return Number(localStorage.getItem(LAST_CHECK_KEY) || 0);
  } catch (e) {
    return 0;
  }
}

/* ---------------- 安装 ---------------- */

export function isStandalone() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches ||
    window.navigator.standalone === true
  );
}

export function isIOS() {
  const ua = navigator.userAgent || '';
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

export function canInstall() {
  return !!deferredPrompt && !isStandalone();
}

export async function promptInstall() {
  if (!deferredPrompt) return 'unavailable';
  try {
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') deferredPrompt = null;
    return outcome;
  } catch (e) {
    return 'unavailable';
  }
}

export function isOnline() {
  return navigator.onLine !== false;
}

export { APP_VERSION };
