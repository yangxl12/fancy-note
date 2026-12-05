// =========================================================
// 状态：极简响应式 store + 全局事件总线
// =========================================================

/**
 * createStore(initial) → { get, set, update, subscribe }
 * 只在值变化时通知订阅者。
 */
export function createStore(initial) {
  let state = initial;
  const subs = new Set();
  return {
    get: () => state,
    set(next) {
      const value = typeof next === 'function' ? next(state) : next;
      if (Object.is(value, state)) return state;
      state = value;
      subs.forEach((fn) => fn(state));
      return state;
    },
    update(patch) {
      return this.set((s) => ({ ...s, ...patch }));
    },
    subscribe(fn, immediate = false) {
      subs.add(fn);
      if (immediate) fn(state);
      return () => subs.delete(fn);
    }
  };
}

/** 跨模块事件总线 */
export const bus = new EventTarget();

export function emit(type, detail) {
  bus.dispatchEvent(new CustomEvent(type, { detail }));
}

export function listen(type, handler) {
  const fn = (e) => handler(e.detail, e);
  bus.addEventListener(type, fn);
  return () => bus.removeEventListener(type, fn);
}
