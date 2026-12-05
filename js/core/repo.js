// =========================================================
// 数据仓库：统一管理待办 / 笔记 / 收藏的读写与持久化
// 视图只订阅 store，AI 也从这里读取上下文
// =========================================================

import { db } from './db.js';
import { createStore, emit } from './store.js';
import { uid } from './utils.js';

export const todos = createStore([]);
export const notes = createStore([]);
export const favorites = createStore([]);

/** 启动时加载全部数据 */
export async function loadAll() {
  const [t, n, f] = await Promise.all([db.all('todos'), db.all('notes'), db.all('quotes')]);
  todos.set(t);
  notes.set(n);
  favorites.set(f.sort((a, b) => b.savedAt - a.savedAt));
  emit('data:loaded');
}

const sortBy = (key, dir = 1) => (a, b) => (a[key] > b[key] ? dir : a[key] < b[key] ? -dir : 0);

/* ---------------- 待办 ---------------- */

export const todoOps = {
  async create(input = {}) {
    const now = Date.now();
    const todo = {
      id: uid('t'),
      title: (input.title || '').trim(),
      note: (input.note || '').trim(),
      priority: input.priority || 2,
      due: input.due || null,
      tags: input.tags || [],
      done: false,
      completedAt: null,
      createdAt: now,
      updatedAt: now
    };
    if (!todo.title) return null;
    todos.set((list) => [todo, ...list]);
    await db.put('todos', todo);
    emit('data:changed', { kind: 'todos' });
    return todo;
  },

  async update(id, patch) {
    let updated = null;
    todos.set((list) =>
      list.map((item) => {
        if (item.id !== id) return item;
        updated = { ...item, ...patch, updatedAt: Date.now() };
        return updated;
      })
    );
    if (updated) {
      await db.put('todos', updated);
      emit('data:changed', { kind: 'todos' });
    }
    return updated;
  },

  async toggle(id, force) {
    const item = todos.get().find((x) => x.id === id);
    if (!item) return null;
    const done = typeof force === 'boolean' ? force : !item.done;
    return this.update(id, { done, completedAt: done ? Date.now() : null });
  },

  async remove(id) {
    const item = todos.get().find((x) => x.id === id);
    todos.set((list) => list.filter((x) => x.id !== id));
    await db.del('todos', id);
    emit('data:changed', { kind: 'todos' });
    return item;
  },

  async removeMany(ids) {
    const set = new Set(ids);
    todos.set((list) => list.filter((x) => !set.has(x.id)));
    await db.delMany('todos', ids);
    emit('data:changed', { kind: 'todos' });
  },

  /** 撤销删除：把记录原样放回 */
  async restore(todo) {
    if (!todo) return;
    todos.set((list) => [todo, ...list.filter((x) => x.id !== todo.id)]);
    await db.put('todos', todo);
    emit('data:changed', { kind: 'todos' });
  },

  async clearDone() {
    const done = todos.get().filter((x) => x.done);
    if (!done.length) return 0;
    await this.removeMany(done.map((x) => x.id));
    return done.length;
  }
};

/* ---------------- 笔记 ---------------- */

export const noteOps = {
  async create(input = {}) {
    const now = Date.now();
    const note = {
      id: uid('n'),
      title: (input.title || '').trim(),
      body: input.body || '',
      tags: input.tags || [],
      pinned: !!input.pinned,
      archived: false,
      deleted: false,
      deletedAt: null,
      createdAt: now,
      updatedAt: now
    };
    notes.set((list) => [note, ...list]);
    await db.put('notes', note);
    emit('data:changed', { kind: 'notes' });
    return note;
  },

  async update(id, patch) {
    let updated = null;
    notes.set((list) =>
      list.map((item) => {
        if (item.id !== id) return item;
        updated = { ...item, ...patch, updatedAt: Date.now() };
        return updated;
      })
    );
    if (updated) {
      await db.put('notes', updated);
      emit('data:changed', { kind: 'notes' });
    }
    return updated;
  },

  async trash(id) {
    return this.update(id, { deleted: true, deletedAt: Date.now(), pinned: false });
  },

  async restore(id) {
    return this.update(id, { deleted: false, deletedAt: null });
  },

  async remove(id) {
    notes.set((list) => list.filter((x) => x.id !== id));
    await db.del('notes', id);
    emit('data:changed', { kind: 'notes' });
  },

  async removeMany(ids) {
    const set = new Set(ids);
    notes.set((list) => list.filter((x) => !set.has(x.id)));
    await db.delMany('notes', ids);
    emit('data:changed', { kind: 'notes' });
  },

  /** 批量修改（多选整理） */
  async updateMany(ids, patch) {
    const set = new Set(ids);
    const changed = [];
    notes.set((list) =>
      list.map((item) => {
        if (!set.has(item.id)) return item;
        const next = { ...item, ...patch, updatedAt: Date.now() };
        changed.push(next);
        return next;
      })
    );
    await db.putMany('notes', changed);
    emit('data:changed', { kind: 'notes' });
    return changed;
  }
};

/* ---------------- 收藏的名言 ---------------- */

export const favOps = {
  has(id) {
    return favorites.get().some((f) => f.id === id);
  },

  async toggle(id) {
    const exists = favorites.get().find((f) => f.id === id);
    if (exists) {
      favorites.set((list) => list.filter((f) => f.id !== id));
      await db.del('quotes', id);
      emit('data:changed', { kind: 'quotes' });
      return false;
    }
    const rec = { id, savedAt: Date.now() };
    favorites.set((list) => [rec, ...list]);
    await db.put('quotes', rec);
    emit('data:changed', { kind: 'quotes' });
    return true;
  }
};

/* ---------------- 上下文（给 AI） ---------------- */

export function openTodos(limit = 20) {
  return todos
    .get()
    .filter((x) => !x.done)
    .sort((a, b) => a.priority - b.priority || (a.due || Infinity) - (b.due || Infinity))
    .slice(0, limit);
}

export function recentNotes(limit = 6) {
  return notes
    .get()
    .filter((x) => !x.deleted && !x.archived)
    .sort(sortBy('updatedAt', -1))
    .slice(0, limit);
}

export function stats() {
  const t = todos.get();
  const n = notes.get();
  return {
    openTasks: t.filter((x) => !x.done).length,
    doneTasks: t.filter((x) => x.done).length,
    totalTasks: t.length,
    notes: n.filter((x) => !x.deleted).length,
    favorites: favorites.get().length
  };
}

/* ---------------- 备份 ---------------- */

export async function exportAll() {
  const [t, n, f] = await Promise.all([db.all('todos'), db.all('notes'), db.all('quotes')]);
  return {
    app: 'fancy-note',
    schema: 1,
    exportedAt: new Date().toISOString(),
    todos: t,
    notes: n,
    quotes: f
  };
}

export async function importAll(data) {
  const t = Array.isArray(data.todos) ? data.todos : [];
  const n = Array.isArray(data.notes) ? data.notes : [];
  const f = Array.isArray(data.quotes) ? data.quotes : [];
  const valid = (rec, key) => rec && typeof rec === 'object' && typeof rec.id === 'string' && key in rec;

  const todosIn = t.filter((x) => valid(x, 'title'));
  const notesIn = n.filter((x) => valid(x, 'body'));
  const quotesIn = f.filter((x) => valid(x, 'savedAt'));

  await Promise.all([
    db.putMany('todos', todosIn),
    db.putMany('notes', notesIn),
    db.putMany('quotes', quotesIn)
  ]);
  await loadAll();
  return todosIn.length + notesIn.length + quotesIn.length;
}

export async function clearAll() {
  await Promise.all([db.clear('todos'), db.clear('notes'), db.clear('quotes')]);
  todos.set([]);
  notes.set([]);
  favorites.set([]);
  emit('data:changed', { kind: 'all' });
}
