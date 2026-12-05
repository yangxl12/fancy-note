// =========================================================
// 触感反馈：轻触 / 成功 / 警告
// =========================================================

let enabled = true;

export function setHaptics(on) {
  enabled = on;
}

export function haptic(kind = 'light') {
  if (!enabled) return;
  if (!('vibrate' in navigator)) return;
  try {
    const map = {
      light: 8,
      medium: 14,
      strong: [18, 30, 18],
      success: [10, 40, 14],
      warning: [24, 50, 24],
      error: [30, 60, 30, 60, 30]
    };
    navigator.vibrate(map[kind] ?? 8);
  } catch (e) {
    /* 某些浏览器在无用户手势时抛错，忽略 */
  }
}
