/* =========================================================
   Fancy Note · Service Worker
   —— 版本化预缓存 + 离线优先 + 用户触发的更新

   更新策略：新版本安装后进入 waiting，不打断正在使用的页面；
   用户在「我的 → 检查更新」点击更新后，发送 SKIP_WAITING 并整页重载。
   ========================================================= */

/* 版本号由 `npm run release <x.y.z>` 同步维护，请勿手改 */
const VERSION = '1.0.0';
const CACHE = `fancy-note-v${VERSION}`;
const CACHE_PREFIX = 'fancy-note';

importScripts('./precache.js');
const PRECACHE = (self.__PRECACHE__ && self.__PRECACHE__.files) || ['./index.html'];

/* ---------------- 安装：预缓存全部静态资源 ---------------- */
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await Promise.all(
        PRECACHE.map(async (url) => {
          // cache: 'reload' 绕过 HTTP 缓存，确保拿到的是新版本文件
          const res = await fetch(new Request(url, { cache: 'reload' }));
          if (!res.ok) throw new Error(`precache failed: ${url} (${res.status})`);
          await cache.put(url, res);
        })
      );
    })()
  );
});

/* ---------------- 激活：清理旧版本缓存并接管 ---------------- */
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE).map((k) => caches.delete(k))
      );
      await self.clients.claim();
    })()
  );
});

/* ---------------- 请求拦截 ---------------- */
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // 第三方请求（如 DeepSeek API）直接放行

  // 版本探测必须走网络
  if (url.pathname.endsWith('/version.json') || url.searchParams.has('__t')) return;

  if (req.mode === 'navigate') {
    event.respondWith(handleNavigate(req));
    return;
  }
  event.respondWith(handleAsset(req));
});

async function handleNavigate(req) {
  const cache = await caches.open(CACHE);
  const cached =
    (await cache.match('./index.html', { ignoreSearch: true })) ||
    (await cache.match('./', { ignoreSearch: true }));
  if (cached) return cached;
  try {
    const res = await fetch(req);
    if (res && res.ok) cache.put('./index.html', res.clone());
    return res;
  } catch (err) {
    return new Response('Offline', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' }
    });
  }
}

async function handleAsset(req) {
  const cache = await caches.open(CACHE);
  const cached = (await cache.match(req)) || (await cache.match(req, { ignoreSearch: true }));
  if (cached) return cached;
  try {
    const res = await fetch(req);
    if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
    return res;
  } catch (err) {
    const accept = req.headers.get('accept') || '';
    if (accept.includes('text/html')) {
      const fallback = await cache.match('./index.html', { ignoreSearch: true });
      if (fallback) return fallback;
    }
    return new Response('', { status: 504 });
  }
}

/* ---------------- 与页面通信 ---------------- */
self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  } else if (data.type === 'GET_VERSION' && event.source) {
    event.source.postMessage({ type: 'VERSION', version: VERSION });
  }
});
