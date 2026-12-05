// =========================================================
// 工具函数：ID、时间、格式化、节流
// =========================================================

/** 唯一 ID（时间有序，便于排序与排查） */
export function uid(prefix = 'id') {
  const t = Date.now().toString(36);
  const r = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${t}${r}`;
}

export const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

export function debounce(fn, wait = 200) {
  let timer = null;
  const wrapped = (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
  wrapped.cancel = () => clearTimeout(timer);
  return wrapped;
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- 日期 ---------- */

export function startOfDay(ts = Date.now()) {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function endOfDay(ts = Date.now()) {
  return startOfDay(ts) + 86400000 - 1;
}

export function isSameDay(a, b) {
  const da = new Date(a);
  const db = new Date(b);
  return (
    da.getFullYear() === db.getFullYear() &&
    da.getMonth() === db.getMonth() &&
    da.getDate() === db.getDate()
  );
}

/** yyyy-mm-dd（本地时区） */
export function toDateInput(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function fromDateInput(str) {
  if (!str) return null;
  const [y, m, d] = str.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d, 23, 59, 59, 999).getTime();
}

/** 相对时间：刚刚 / 5 分钟前 / 昨天 / 3 月 12 日 */
export function formatRelative(ts, lang = 'zh') {
  if (!ts) return '';
  const now = Date.now();
  const diff = now - ts;
  const zh = lang === 'zh';
  if (diff < 45000) return zh ? '刚刚' : 'just now';
  if (diff < 3600000) {
    const m = Math.floor(diff / 60000);
    return zh ? `${m} 分钟前` : `${m}m ago`;
  }
  if (isSameDay(ts, now)) {
    const h = Math.floor(diff / 3600000);
    return zh ? `${h} 小时前` : `${h}h ago`;
  }
  if (isSameDay(ts, now - 86400000)) return zh ? '昨天' : 'Yesterday';
  const d = new Date(ts);
  const sameYear = d.getFullYear() === new Date(now).getFullYear();
  if (zh) {
    return sameYear ? `${d.getMonth() + 1} 月 ${d.getDate()} 日` : `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`;
  }
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: sameYear ? undefined : 'numeric'
  });
}

/** 截止日期文案与状态 */
export function describeDue(due, lang = 'zh') {
  if (!due) return null;
  const zh = lang === 'zh';
  const today = startOfDay();
  const day = startOfDay(due);
  const diffDays = Math.round((day - today) / 86400000);
  const d = new Date(due);
  const md = zh
    ? `${d.getMonth() + 1}月${d.getDate()}日`
    : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  if (diffDays < 0) {
    return { text: zh ? `逾期 ${Math.abs(diffDays)} 天` : `${Math.abs(diffDays)}d overdue`, state: 'over' };
  }
  if (diffDays === 0) return { text: zh ? '今天' : 'Today', state: 'today' };
  if (diffDays === 1) return { text: zh ? '明天' : 'Tomorrow', state: 'soon' };
  if (diffDays <= 7) {
    const wd = zh
      ? ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()]
      : d.toLocaleDateString('en-US', { weekday: 'short' });
    return { text: wd, state: 'soon' };
  }
  return { text: md, state: 'later' };
}

/** 长日期：12 月 5 日 · 周六 */
export function formatLongDate(ts, lang = 'zh') {
  const d = new Date(ts);
  if (lang === 'zh') {
    const wd = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()];
    return `${d.getMonth() + 1} 月 ${d.getDate()} 日 · ${wd}`;
  }
  return d.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric'
  });
}

/** 稳定的字符串哈希（用于每日名言选取） */
export function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function dayKey(ts = Date.now()) {
  const d = new Date(ts);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  let v = bytes;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

/** 搜索高亮：返回已转义、带 <mark> 的安全 HTML */
export function highlight(text, query, escFn) {
  const safe = escFn(text || '');
  const q = (query || '').trim();
  if (!q) return safe;
  const escaped = escFn(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (!escaped) return safe;
  return safe.replace(new RegExp(`(${escaped})`, 'gi'), '<mark>$1</mark>');
}

/** 提取摘要：去掉多余空行与 Markdown 标记 */
export function excerpt(text, max = 140) {
  const clean = (text || '')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_`>]/g, '')
    .replace(/^\s*[-*]\s+/gm, '· ')
    .replace(/\n{2,}/g, '\n')
    .trim();
  return clean.length > max ? clean.slice(0, max).trim() + '…' : clean;
}

/** 统计字数（中文按字，英文按词） */
export function countWords(text) {
  if (!text) return 0;
  const cjk = (text.match(/[\u4e00-\u9fff\u3400-\u4dbf]/g) || []).length;
  const latin = (text.replace(/[\u4e00-\u9fff\u3400-\u4dbf]/g, ' ').match(/[A-Za-z0-9_'’-]+/g) || [])
    .length;
  return cjk + latin;
}
