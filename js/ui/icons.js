// =========================================================
// 图标集：统一 24 网格、1.6 线宽、圆头圆角、currentColor
// =========================================================

const P = {
  'check-double': '<path d="M3 12.5l4.5 4.5L15 8"/><path d="M12.5 15.5l1.5 1.5 7-8"/>',
  note: '<path d="M5 4h9l5 5v11H5z"/><path d="M14 4v5h5"/><path d="M8.5 13h7M8.5 16.5h4.5"/>',
  spark: '<path d="M12 3c.6 4.2 2.8 6.4 9 7-6.2.6-8.4 2.8-9 9-.6-6.2-2.8-8.4-9-9 6.2-.6 8.4-2.8 9-7z"/><path d="M19 3v3M20.5 4.5h-3"/>',
  person: '<circle cx="12" cy="8" r="3.6"/><path d="M4.8 20c.9-3.6 3.7-5.4 7.2-5.4s6.3 1.8 7.2 5.4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  trash: '<path d="M4 7h16"/><path d="M9.5 7V5.2c0-.7.5-1.2 1.2-1.2h2.6c.7 0 1.2.5 1.2 1.2V7"/><path d="M6.5 7l.8 11.2c.1 1 .9 1.8 1.9 1.8h5.6c1 0 1.8-.8 1.9-1.8L17.5 7"/><path d="M10.5 11v5M13.5 11v5"/>',
  pencil: '<path d="M4 20l1-4.5L16.5 4a2.1 2.1 0 0 1 3 3L8 18.5 4 20z"/><path d="M14.5 6l3 3"/>',
  star: '<path d="M12 3.6l2.6 5.3 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8L3.5 9.7l5.9-.8z"/>',
  'star-filled':
    '<path fill="currentColor" d="M12 3.6l2.6 5.3 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8L3.5 9.7l5.9-.8z"/>',
  share:
    '<path d="M12 15V4"/><path d="M8 7.5L12 3.5l4 4"/><path d="M5 13v5.5c0 .8.7 1.5 1.5 1.5h11c.8 0 1.5-.7 1.5-1.5V13"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2.2"/><path d="M15 9V6.2c0-1.2-1-2.2-2.2-2.2H6.2C5 4 4 5 4 6.2v6.6C4 14 5 15 6.2 15H9"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 6.2"/><path d="M20 5v6h-6"/>',
  'chevron-right': '<path d="M9 6l6 6-6 6"/>',
  'chevron-left': '<path d="M15 6l-6 6 6 6"/>',
  'chevron-down': '<path d="M6 9l6 6 6-6"/>',
  calendar: '<rect x="4" y="5.5" width="16" height="15" rx="2.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  flag: '<path d="M6 21V4"/><path d="M6 5h10.5l-1.8 3.5 1.8 3.5H6"/>',
  pin: '<path d="M9 4h6l-1 6 3 3H7l3-3z"/><path d="M12 13v7"/>',
  archive:
    '<rect x="3.5" y="4.5" width="17" height="4.5" rx="1.5"/><path d="M5.5 9v9.5c0 .8.7 1.5 1.5 1.5h10c.8 0 1.5-.7 1.5-1.5V9"/><path d="M10 13h4"/>',
  inbox:
    '<path d="M4 13l2.2-7.3c.3-1 1.2-1.7 2.3-1.7h7c1.1 0 2 .7 2.3 1.7L20 13v5.5c0 .8-.7 1.5-1.5 1.5h-13c-.8 0-1.5-.7-1.5-1.5z"/><path d="M4 13h4.5l1 2.5h5l1-2.5H20"/>',
  sliders: '<path d="M5 7h9M18 7h1M5 17h1M10 17h9"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  key: '<circle cx="8" cy="14" r="4"/><path d="M11 11l8-8"/><path d="M16.5 5.5l2.5 2.5"/><path d="M14 8l2 2"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
  'eye-off':
    '<path d="M3 3l18 18"/><path d="M10.6 6.1c.5-.1 1-.1 1.4-.1 6 0 9.5 6 9.5 6s-1 1.7-2.8 3.3"/><path d="M6.5 7.8C4 9.5 2.5 12 2.5 12s3.5 6 9.5 6c1.4 0 2.6-.3 3.7-.8"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  moon: '<path d="M20 14.2A8.2 8.2 0 0 1 9.8 4a8.2 8.2 0 1 0 10.2 10.2z"/>',
  monitor: '<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M8.5 20h7M12 16.5V20"/>',
  download: '<path d="M12 4v11"/><path d="M7.5 10.5L12 15l4.5-4.5"/><path d="M5 19.5h14"/>',
  upload: '<path d="M12 15V4"/><path d="M7.5 8.5L12 4l4.5 4.5"/><path d="M5 19.5h14"/>',
  'cloud-off':
    '<path d="M3 3l18 18"/><path d="M7.5 18.5a4.5 4.5 0 0 1-.7-8.9"/><path d="M9.5 6.2A5.5 5.5 0 0 1 17.5 9a4 4 0 0 1 2.6 6.3"/>',
  wifi: '<path d="M3.5 9.5a12.5 12.5 0 0 1 17 0"/><path d="M6.5 12.8a8.2 8.2 0 0 1 11 0"/><path d="M9.5 16a4 4 0 0 1 5 0"/><circle cx="12" cy="19" r=".9" fill="currentColor" stroke="none"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5"/><circle cx="12" cy="7.8" r=".9" fill="currentColor" stroke="none"/>',
  alert:
    '<path d="M12 4.5l8.5 15h-17z"/><path d="M12 10v4.2"/><circle cx="12" cy="17" r=".9" fill="currentColor" stroke="none"/>',
  sparkle:
    '<path d="M11 3.5c.5 3.6 2.4 5.5 6.5 6-4.1.5-6 2.4-6.5 6-.5-3.6-2.4-5.5-6.5-6 4.1-.5 6-2.4 6.5-6z"/><path d="M18.5 15.5c.2 1.5 1 2.3 2.5 2.5-1.5.2-2.3 1-2.5 2.5-.2-1.5-1-2.3-2.5-2.5 1.5-.2 2.3-1 2.5-2.5z"/>',
  'arrow-up': '<path d="M12 19V5"/><path d="M6 11l6-6 6 6"/>',
  'arrow-right': '<path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>',
  dots:
    '<circle cx="5.5" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="18.5" cy="12" r="1.4" fill="currentColor" stroke="none"/>',
  restore: '<path d="M4 11a8 8 0 1 0 2.4-5.7"/><path d="M4 4.5V11h6.5"/>',
  flask:
    '<path d="M9.5 3.5h5"/><path d="M10.5 3.5v5.2L5.4 17.6c-.9 1.6.2 3.4 2 3.4h9.2c1.8 0 2.9-1.8 2-3.4l-5.1-8.9V3.5"/><path d="M7.5 14.5h9"/>',
  question:
    '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.6 2.3c-.8.5-1.2 1-1.2 2"/><circle cx="12" cy="16.8" r=".9" fill="currentColor" stroke="none"/>',
  tube: '<path d="M9 3.5h6"/><path d="M10 3.5v11a2 2 0 0 0 4 0v-11"/><path d="M10 9.5h4"/>',
  scale:
    '<path d="M12 4v16"/><path d="M6 20h12"/><path d="M5 8h14"/><path d="M5 8l-2.5 6a3 3 0 0 0 5 0z"/><path d="M19 8l-2.5 6a3 3 0 0 0 5 0z"/>',
  compass: '<circle cx="12" cy="12" r="8.5"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><circle cx="8.5" cy="8.5" r="1" fill="currentColor" stroke="none"/><circle cx="15.5" cy="8.5" r="1" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="8.5" cy="15.5" r="1" fill="currentColor" stroke="none"/><circle cx="15.5" cy="15.5" r="1" fill="currentColor" stroke="none"/>',
  list: '<path d="M4 6h2M4 12h2M4 18h2"/><path d="M9 6h11M9 12h11M9 18h11"/>',
  send: '<path d="M20 4L3.5 10.5l6.5 2.5 2.5 6.5z"/><path d="M20 4l-10 9"/>',
  bolt: '<path d="M13 3L5 13.5h6L10 21l8-10.5h-6z"/>',
  tag: '<path d="M4 12.5V5.5c0-.8.7-1.5 1.5-1.5h7l7.5 7.5-8.5 8.5z"/><circle cx="8.2" cy="8.2" r="1.2"/>',
  lock: '<rect x="5" y="10.5" width="14" height="9.5" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
  phone: '<rect x="6.5" y="3" width="11" height="18" rx="2.5"/><path d="M10.5 18h3"/>',
  external:
    '<path d="M14 4.5h5.5V10"/><path d="M19.5 4.5L11 13"/><path d="M18 14.5v4a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6h4"/>',
  stop: '<rect x="7" y="7" width="10" height="10" rx="2.2" fill="currentColor" stroke="none"/>',
  'text-size': '<path d="M4 6.5V5h11v1.5"/><path d="M9.5 5v14"/><path d="M7 19h5"/><path d="M15 11.5V10h6v1.5"/><path d="M18 10v9"/><path d="M16.5 19h3"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17"/><path d="M12 3.5c2.4 2.4 3.6 5.2 3.6 8.5s-1.2 6.1-3.6 8.5c-2.4-2.4-3.6-5.2-3.6-8.5S9.6 5.9 12 3.5z"/>',
  feather: '<path d="M19.5 4.5c-6 0-11 3.5-12.5 9.5L5 20l6-2c6-1.5 9.5-6.5 8.5-13.5z"/><path d="M5 20l7.5-7.5"/>'
};

export const iconNames = Object.keys(P);

/** 返回 SVG 字符串 */
export function icon(name, cls = '') {
  const body = P[name] || P.info;
  return (
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" ` +
    `stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${cls ? ` class="${cls}"` : ''}>${body}</svg>`
  );
}

/** 把页面里带 data-icon 的占位元素替换成真实图标 */
export function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((node) => {
    const name = node.dataset.icon;
    if (!name || node.dataset.iconDone === name) return;
    node.innerHTML = icon(name);
    node.dataset.iconDone = name;
  });
}
