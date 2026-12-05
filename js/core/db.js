// =========================================================
// 本地存储：IndexedDB 封装（失败时自动降级到内存）
// =========================================================

const DB_NAME = 'fancy-note';
const DB_VERSION = 1;

/** 对象仓库：todos / notes / quotes / kv */
const STORES = {
  todos: { keyPath: 'id', indexes: ['createdAt', 'updatedAt'] },
  notes: { keyPath: 'id', indexes: ['createdAt', 'updatedAt'] },
  quotes: { keyPath: 'id', indexes: ['savedAt'] },
  kv: { keyPath: 'key', indexes: [] }
};

let dbPromise = null;
const memory = new Map();

function memStore(name) {
  if (!memory.has(name)) memory.set(name, new Map());
  return memory.get(name);
}

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (!('indexedDB' in self)) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const [name, def] of Object.entries(STORES)) {
        if (db.objectStoreNames.contains(name)) continue;
        const store = db.createObjectStore(name, { keyPath: def.keyPath });
        def.indexes.forEach((idx) => store.createIndex(idx, idx, { unique: false }));
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('IndexedDB blocked'));
  }).catch((err) => {
    console.warn('[db] 降级到内存存储：', err && err.message);
    return null;
  });
  return dbPromise;
}

function tx(db, store, mode, run) {
  return new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    const os = t.objectStore(store);
    let result;
    try {
      result = run(os);
    } catch (err) {
      reject(err);
      return;
    }
    t.oncomplete = () => resolve(result && 'result' in result ? result.result : result);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error || new Error('transaction aborted'));
  });
}

function reqToPromise(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export const db = {
  async all(store) {
    const d = await openDB();
    if (!d) return Array.from(memStore(store).values());
    return tx(d, store, 'readonly', (os) => reqToPromise(os.getAll()));
  },

  async get(store, id) {
    const d = await openDB();
    if (!d) return memStore(store).get(id) ?? null;
    return tx(d, store, 'readonly', (os) => reqToPromise(os.get(id)));
  },

  async put(store, value) {
    const d = await openDB();
    if (!d) {
      memStore(store).set(value[STORES[store].keyPath], value);
      return value;
    }
    await tx(d, store, 'readwrite', (os) => os.put(value));
    return value;
  },

  async putMany(store, values) {
    if (!values.length) return;
    const d = await openDB();
    if (!d) {
      values.forEach((v) => memStore(store).set(v[STORES[store].keyPath], v));
      return;
    }
    await tx(d, store, 'readwrite', (os) => {
      values.forEach((v) => os.put(v));
    });
  },

  async del(store, id) {
    const d = await openDB();
    if (!d) {
      memStore(store).delete(id);
      return;
    }
    await tx(d, store, 'readwrite', (os) => os.delete(id));
  },

  async delMany(store, ids) {
    if (!ids.length) return;
    const d = await openDB();
    if (!d) {
      ids.forEach((id) => memStore(store).delete(id));
      return;
    }
    await tx(d, store, 'readwrite', (os) => {
      ids.forEach((id) => os.delete(id));
    });
  },

  async clear(store) {
    const d = await openDB();
    if (!d) {
      memStore(store).clear();
      return;
    }
    await tx(d, store, 'readwrite', (os) => os.clear());
  },

  async getKV(key, fallback = null) {
    const rec = await this.get('kv', key);
    return rec ? rec.value : fallback;
  },

  async setKV(key, value) {
    return this.put('kv', { key, value, updatedAt: Date.now() });
  },

  /** 估算占用空间（字节） */
  async estimate() {
    try {
      if (navigator.storage && navigator.storage.estimate) {
        const { usage = 0, quota = 0 } = await navigator.storage.estimate();
        return { usage, quota };
      }
    } catch (e) {
      /* ignore */
    }
    return { usage: 0, quota: 0 };
  },

  /** 申请持久化存储，降低系统清理缓存的概率 */
  async persist() {
    try {
      if (navigator.storage && navigator.storage.persist) {
        return await navigator.storage.persist();
      }
    } catch (e) {
      /* ignore */
    }
    return false;
  }
};
