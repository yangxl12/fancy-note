// =========================================================
// 主题：跟随系统 / 亮 / 暗，支持圆形揭示过渡
// =========================================================

import { emit } from './store.js';

const KEY = 'fn.theme';
const MODES = ['system', 'light', 'dark'];
const media = window.matchMedia('(prefers-color-scheme: dark)');

let mode = 'system';

function resolve(m) {
  return m === 'system' ? (media.matches ? 'dark' : 'light') : m;
}

function applyTheme() {
  const root = document.documentElement;
  const theme = resolve(mode);
  root.dataset.theme = theme;
  root.dataset.themeMode = mode;
  // 统一用一个动态 theme-color（安装后的状态栏颜色依赖它）
  let meta = document.querySelector('meta[name="theme-color"]:not([media])');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'theme-color';
    document.head.appendChild(meta);
  }
  meta.content = theme === 'dark' ? '#0C0C0E' : '#F7F5F0';
  document.querySelectorAll('meta[name="theme-color"][media]').forEach((m) => m.remove());
  emit('theme:changed', { mode, theme });
}

export function initTheme() {
  try {
    const stored = localStorage.getItem(KEY);
    if (MODES.includes(stored)) mode = stored;
  } catch (e) {
    /* ignore */
  }
  applyTheme();
  media.addEventListener('change', () => {
    if (mode === 'system') applyTheme();
  });
}

export function getThemeMode() {
  return mode;
}

export function getTheme() {
  return resolve(mode);
}

/**
 * 切换主题。origin 为 {x, y}（视口坐标）时使用圆形揭示过渡。
 */
export function setThemeMode(next, origin) {
  if (!MODES.includes(next) || next === mode) return;
  const from = resolve(mode);
  mode = next;
  try {
    localStorage.setItem(KEY, mode);
  } catch (e) {
    /* ignore */
  }
  const to = resolve(mode);
  if (from === to) {
    applyTheme();
    return;
  }

  const reduced =
    document.documentElement.dataset.motion === 'reduced' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!origin || reduced || !document.startViewTransition) {
    applyTheme();
    return;
  }

  // View Transitions：圆形揭示
  const root = document.documentElement;
  root.style.setProperty('--rx', origin.x + 'px');
  root.style.setProperty('--ry', origin.y + 'px');
  try {
    const transition = document.startViewTransition(() => applyTheme());
    transition.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${origin.x}px ${origin.y}px)`,
              `circle(${Math.hypot(
                Math.max(origin.x, innerWidth - origin.x),
                Math.max(origin.y, innerHeight - origin.y)
              )}px at ${origin.x}px ${origin.y}px)`
            ]
          },
          {
            duration: 620,
            easing: 'cubic-bezier(0.65, 0, 0.35, 1)',
            pseudoElement: '::view-transition-new(root)'
          }
        );
      })
      .catch(() => {});
  } catch (e) {
    applyTheme();
  }
}

export function cycleTheme(origin) {
  const idx = MODES.indexOf(mode);
  setThemeMode(MODES[(idx + 1) % MODES.length], origin);
}
