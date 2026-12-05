// =========================================================
// 随手记：快速捕捉 / 编辑 / 检索 / 整理（置顶、标签、归档、回收站、多选）
// =========================================================

import { notes, noteOps } from '../core/repo.js';
import { t, getLang } from '../core/i18n.js';
import { icon } from '../ui/icons.js';
import { el, html, raw, esc } from '../core/dom.js';
import { formatRelative, highlight, excerpt, countWords, debounce } from '../core/utils.js';
import { openSheet } from '../ui/sheet.js';
import { toast } from '../ui/toast.js';
import { confirmDialog } from '../ui/dialog.js';
import { emptyState } from '../ui/empty.js';
import { createTagEditor, renderTags } from '../ui/tags.js';
import { createHero, themeAction, bindHeroScroll, refreshThemeIcons } from '../ui/view.js';
import { haptic } from '../core/haptics.js';
import { listen } from '../core/store.js';
import { openAI } from './ai.js';

const FILTERS = ['all', 'pinned', 'archived', 'trash'];
const FILTER_KEY = 'fn.notes.filter';

let root = null;
let filter = 'all';
let query = '';
let activeTag = null;
let selectMode = false;
let selected = new Set();
let freshIds = new Set();
let unsubscribe = null;

/* ---------------- 过滤与排序 ---------------- */

function inScope(note, f = filter) {
  switch (f) {
    case 'pinned':
      return note.pinned && !note.deleted && !note.archived;
    case 'archived':
      return note.archived && !note.deleted;
    case 'trash':
      return note.deleted;
    default:
      return !note.deleted && !note.archived;
  }
}

function matchesQuery(note, q) {
  if (!q) return true;
  const needle = q.toLowerCase();
  return (
    (note.title || '').toLowerCase().includes(needle) ||
    (note.body || '').toLowerCase().includes(needle) ||
    (note.tags || []).some((tag) => tag.toLowerCase().includes(needle))
  );
}

function visibleNotes() {
  const list = notes.get().filter((n) => inScope(n));
  const q = query.trim();
  return list
    .filter((n) => matchesQuery(n, q))
    .filter((n) => !activeTag || (n.tags || []).includes(activeTag))
    .sort((a, b) => {
      if (filter === 'trash') return (b.deletedAt || 0) - (a.deletedAt || 0);
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return b.updatedAt - a.updatedAt;
    });
}

function allTags() {
  const set = new Map();
  notes
    .get()
    .filter((n) => inScope(n))
    .forEach((n) => (n.tags || []).forEach((tag) => set.set(tag, (set.get(tag) || 0) + 1)));
  return [...set.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

/* ---------------- 渲染 ---------------- */

function noteHTML(note, index) {
  const lang = getLang();
  const title = note.title || t('notes.untitled');
  const body = excerpt(note.body, 180) || t('notes.noContent');
  const isFresh = freshIds.has(note.id);
  const isSelected = selected.has(note.id);
  return html`<button type="button" class="note${note.pinned ? ' is-pinned' : ''}${isSelected ? ' is-selected' : ''}${isFresh ? ' enter' : ''}"
      data-id="${note.id}" data-act="open" style="--i:${Math.min(index, 8)}">
    <div class="note__head">
      <h3 class="note__title">${raw(highlight(title, query, esc))}</h3>
      ${note.pinned ? raw(`<span class="note__pin">${icon('pin')}</span>`) : ''}
    </div>
    <p class="note__excerpt clamp-3">${raw(highlight(body, query, esc))}</p>
    <div class="note__foot">
      ${raw(renderTags(note.tags, 2))}
      <span class="note__time">${formatRelative(filter === 'trash' ? note.deletedAt : note.updatedAt, lang)}</span>
    </div>
    ${selectMode ? raw(`<span class="note__select">${icon('check')}</span>`) : ''}
  </button>`;
}

function renderFilters() {
  const box = root.querySelector('[data-role="filters"]');
  box.innerHTML = FILTERS.map((f) => {
    const n = notes.get().filter((x) => inScope(x, f)).length;
    return html`<button type="button" class="chip${f === filter ? ' is-active' : ''}" data-filter="${f}">
      <span>${t(`notes.filter.${f}`)}</span><span class="chip__count">${n}</span>
    </button>`;
  }).join('');
}

function renderTagsRow() {
  const box = root.querySelector('[data-role="tags"]');
  const tags = filter === 'trash' ? [] : allTags();
  box.hidden = !tags.length;
  if (!tags.length) {
    box.innerHTML = '';
    return;
  }
  if (activeTag && !tags.some(([tag]) => tag === activeTag)) activeTag = null;
  box.innerHTML =
    html`<button type="button" class="chip${!activeTag ? ' is-active' : ''}" data-tag="">${t('common.all')}</button>` +
    tags
      .map(
        ([tag, n]) =>
          html`<button type="button" class="chip${activeTag === tag ? ' is-active' : ''}" data-tag="${tag}"><span>#${tag}</span><span class="chip__count">${n}</span></button>`
      )
      .join('');
}

function renderMeta() {
  const box = root.querySelector('[data-role="meta"]');
  const count = visibleNotes().length;
  const left = selectMode
    ? t('notes.selected', { n: selected.size })
    : count === 1
      ? t('notes.countOne')
      : t('notes.count', { n: count });

  let right = '';
  if (selectMode) {
    right = `<button type="button" class="section__more" data-act="select-all">${t('notes.selectAll')}</button>`;
  } else if (filter === 'trash' && notes.get().some((n) => n.deleted)) {
    right = `<button type="button" class="section__more" data-act="empty-trash">${t('notes.emptyTrash')}</button>`;
  }
  box.innerHTML = html`<span>${left}</span>${raw(right)}`;
}

function renderGrid() {
  const box = root.querySelector('[data-role="grid"]');
  const list = visibleNotes();
  if (!list.length) {
    box.className = '';
    box.innerHTML = '';
    const key = query.trim() ? 'search' : filter;
    const art = query.trim() ? 'search' : filter === 'trash' ? 'trash' : filter === 'archived' ? 'archive' : filter === 'pinned' ? 'star' : 'notes';
    box.appendChild(
      emptyState({
        art,
        title: t(`notes.empty.${key}.title`),
        desc: t(`notes.empty.${key}.desc`),
        action: !query.trim() && filter === 'all' ? t('notes.editor.new') : '',
        onAction: () => openEditor(null)
      })
    );
    freshIds.clear();
    return;
  }
  box.className = 'notes-grid';
  box.innerHTML = list.map((n, i) => noteHTML(n, i)).join('');
  freshIds.clear();
}

function renderSelbar() {
  const bar = root.querySelector('[data-role="selbar"]');
  bar.classList.toggle('is-visible', selectMode);
  if (!selectMode) return;
  const inTrash = filter === 'trash';
  const inArchive = filter === 'archived';
  bar.innerHTML = html`<div class="selbar__inner">
    <span class="selbar__count">${t('notes.selected', { n: selected.size })}</span>
    ${inTrash
      ? raw(`<button type="button" class="selbar__btn" data-sel="restore">${icon('restore')}<span>${t('notes.restore')}</span></button>`)
      : raw(`<button type="button" class="selbar__btn" data-sel="pin">${icon('pin')}<span>${t('notes.pin')}</span></button>`)}
    ${inTrash
      ? ''
      : inArchive
        ? raw(`<button type="button" class="selbar__btn" data-sel="unarchive">${icon('inbox')}<span>${t('notes.unarchive')}</span></button>`)
        : raw(`<button type="button" class="selbar__btn" data-sel="archive">${icon('archive')}<span>${t('notes.archive')}</span></button>`)}
    <button type="button" class="selbar__btn selbar__btn--danger" data-sel="${inTrash ? 'purge' : 'trash'}">
      ${raw(icon('trash'))}<span>${inTrash ? t('notes.deleteForever') : t('notes.trash')}</span>
    </button>
  </div>`;
}

function render() {
  if (!root) return;
  renderFilters();
  renderTagsRow();
  renderMeta();
  renderGrid();
  renderSelbar();
  const fab = root.querySelector('.fab');
  if (fab) fab.classList.toggle('is-hidden', selectMode);
  const selectBtn = root.querySelector('[data-act="select"]');
  if (selectBtn) {
    selectBtn.classList.toggle('is-on', selectMode);
    selectBtn.setAttribute('aria-label', selectMode ? t('notes.selectDone') : t('notes.select'));
  }
}

/* ---------------- 选择模式 ---------------- */

function setSelectMode(on) {
  if (selectMode === on) return;
  selectMode = on;
  selected = new Set();
  render();
}

function toggleSelect(id) {
  if (selected.has(id)) selected.delete(id);
  else selected.add(id);
  const card = root.querySelector(`.note[data-id="${CSS.escape(id)}"]`);
  if (card) card.classList.toggle('is-selected', selected.has(id));
  renderMeta();
  renderSelbar();
}

async function bulkAction(action) {
  const ids = [...selected];
  if (!ids.length) return;
  switch (action) {
    case 'pin':
      await noteOps.updateMany(ids, { pinned: true });
      toast(t('notes.pinned'));
      break;
    case 'archive':
      await noteOps.updateMany(ids, { archived: true, pinned: false });
      toast(t('notes.archived'));
      break;
    case 'unarchive':
      await noteOps.updateMany(ids, { archived: false });
      toast(t('notes.unarchived'));
      break;
    case 'trash':
      await noteOps.updateMany(ids, { deleted: true, deletedAt: Date.now(), pinned: false });
      toast(t('notes.trashed'));
      break;
    case 'restore':
      await noteOps.updateMany(ids, { deleted: false, deletedAt: null });
      toast(t('notes.restored'));
      break;
    case 'purge': {
      const ok = await confirmDialog({
        title: t('notes.deleteForever.title'),
        desc: t('notes.deleteForever.desc', { title: t('notes.selected', { n: ids.length }) }),
        confirmText: t('notes.deleteForever'),
        danger: true
      });
      if (!ok) return;
      await noteOps.removeMany(ids);
      toast(t('notes.deleted'));
      break;
    }
    default:
      return;
  }
  haptic('success');
  selected = new Set();
  selectMode = false;
  render();
}

/* ---------------- 编辑器 ---------------- */

function autoGrow(textarea) {
  textarea.style.height = 'auto';
  textarea.style.height = Math.max(220, textarea.scrollHeight) + 'px';
}

function openEditor(existing) {
  const isEdit = !!existing;
  const note = existing || { title: '', body: '', tags: [], pinned: false };
  const tagEditor = createTagEditor(note.tags || []);

  const body = el(
    html`<div class="editor">
      <input class="editor__title" type="text" maxlength="120" placeholder="${t('notes.editor.titlePlaceholder')}" value="${note.title || ''}" autocomplete="off">
      <div class="editor__meta">
        <span data-role="time"></span>
        <span>·</span>
        <span data-role="words"></span>
        <span style="flex:1"></span>
        <button type="button" class="tag tag--gold" data-role="pin" style="cursor:pointer">
          ${raw(icon('pin'))}<span>${note.pinned ? t('notes.unpin') : t('notes.pin')}</span>
        </button>
      </div>
      <textarea class="editor__body" placeholder="${t('notes.editor.bodyPlaceholder')}" spellcheck="false">${note.body || ''}</textarea>
      <div data-role="tags"></div>
      <div class="editor__toolbar">
        <button type="button" class="chip" data-ai="polish">${raw(icon('sparkle'))}<span>${t('notes.ai.polish')}</span></button>
        <button type="button" class="chip" data-ai="summarize">${raw(icon('list'))}<span>${t('notes.ai.summarize')}</span></button>
        <button type="button" class="chip" data-ai="title">${raw(icon('text-size'))}<span>${t('notes.ai.title')}</span></button>
      </div>
    </div>`
  );
  body.querySelector('[data-role="tags"]').appendChild(tagEditor.el);

  const footer = el(
    html`<div style="display:flex;gap:10px;width:100%">
      ${isEdit ? html`<button type="button" class="btn btn--danger btn--sm" data-role="delete" aria-label="${t('notes.trash')}">${raw(icon('trash'))}</button>` : ''}
      <button type="button" class="btn btn--soft" data-role="cancel" style="flex:1">${t('common.cancel')}</button>
      <button type="button" class="btn btn--primary" data-role="save" style="flex:1.4">${t('common.save')}</button>
    </div>`
  );

  let pinned = !!note.pinned;
  let committed = false;

  const titleInput = body.querySelector('.editor__title');
  const bodyInput = body.querySelector('.editor__body');
  const timeEl = body.querySelector('[data-role="time"]');
  const wordsEl = body.querySelector('[data-role="words"]');
  const pinBtn = body.querySelector('[data-role="pin"]');

  const refreshMeta = () => {
    timeEl.textContent = isEdit
      ? formatRelative(note.updatedAt, getLang())
      : formatRelative(Date.now(), getLang());
    wordsEl.textContent = t('notes.words', { n: countWords(titleInput.value + bodyInput.value) });
  };

  const sheet = openSheet({
    title: isEdit ? t('notes.editor.edit') : t('notes.editor.new'),
    body,
    footer,
    tall: true,
    onClose: () => {
      if (!committed) persist({ silent: true });
    }
  });

  const isDirty = () =>
    titleInput.value.trim() !== (note.title || '').trim() ||
    bodyInput.value !== (note.body || '') ||
    JSON.stringify(tagEditor.getTags()) !== JSON.stringify(note.tags || []) ||
    pinned !== !!note.pinned;

  async function persist({ silent = false } = {}) {
    const title = titleInput.value.trim();
    const text = bodyInput.value;
    const tags = tagEditor.getTags();
    if (!isEdit) {
      if (!title && !text.trim()) return; // 空白新笔记直接丢弃
      const created = await noteOps.create({ title, body: text, tags, pinned });
      freshIds.add(created.id);
      if (!silent) toast(t('notes.saved'), { duration: 1400 });
      return;
    }
    if (!isDirty()) return;
    await noteOps.update(note.id, { title, body: text, tags, pinned });
    if (!silent) toast(t('notes.saved'), { duration: 1400 });
  }

  const commit = async () => {
    committed = true;
    await persist();
    haptic('success');
    sheet.close();
  };

  bodyInput.addEventListener('input', () => {
    autoGrow(bodyInput);
    refreshMeta();
  });
  titleInput.addEventListener('input', refreshMeta);

  pinBtn.addEventListener('click', () => {
    pinned = !pinned;
    pinBtn.querySelector('span').textContent = pinned ? t('notes.unpin') : t('notes.pin');
    pinBtn.classList.toggle('tag--gold', pinned);
    pinBtn.style.opacity = pinned ? '1' : '0.7';
    haptic('light');
  });

  footer.querySelector('[data-role="save"]').addEventListener('click', commit);
  footer.querySelector('[data-role="cancel"]').addEventListener('click', () => {
    committed = true;
    sheet.close();
  });
  footer.querySelector('[data-role="delete"]')?.addEventListener('click', async () => {
    committed = true;
    sheet.close();
    await noteOps.trash(note.id);
    toast(t('notes.trashed'), {
      duration: 4200,
      action: { label: t('common.undo'), onClick: () => noteOps.restore(note.id) }
    });
  });

  // AI 工具
  body.querySelector('.editor__toolbar').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-ai]');
    if (!btn) return;
    const kind = btn.dataset.ai;
    const current = { title: titleInput.value, body: bodyInput.value };
    if (!current.body.trim() && kind !== 'title') {
      toast(t('notes.noContent'), { type: 'error' });
      return;
    }
    openAI({
      kind,
      note: current,
      onReplace: (text) => {
        bodyInput.value = text;
        autoGrow(bodyInput);
        refreshMeta();
        toast(t('ai.replaced'));
      },
      onAppend: (text) => {
        bodyInput.value = (bodyInput.value.trim() + '\n\n' + text).trim();
        autoGrow(bodyInput);
        refreshMeta();
        toast(t('ai.appended'));
      },
      onTitle: (text) => {
        titleInput.value = text.replace(/^["「『#\s]+|["」』\s]+$/g, '').slice(0, 60);
        refreshMeta();
      }
    });
  });

  refreshMeta();
  autoGrow(bodyInput);
  setTimeout(() => (isEdit ? bodyInput : titleInput).focus(), 240);
  return sheet;
}

/* ---------------- 挂载 ---------------- */

export function mountNotes(view) {
  root = view;
  try {
    const stored = localStorage.getItem(FILTER_KEY);
    if (FILTERS.includes(stored)) filter = stored;
  } catch (e) {
    /* ignore */
  }

  const hero = createHero({
    title: t('notes.title'),
    sub: t('notes.sub'),
    actions: [
      {
        act: 'select',
        icon: 'list',
        label: t('notes.select'),
        onClick: () => setSelectMode(!selectMode)
      },
      themeAction()
    ]
  });
  view.innerHTML = '';
  view.appendChild(hero.el);

  const container = el(
    html`<div class="container">
      <div class="search notes__search" data-role="search">
        ${raw(icon('search'))}
        <input type="search" placeholder="${t('notes.search.placeholder')}" aria-label="${t('notes.search.placeholder')}" autocomplete="off" enterkeyhint="search">
        <button type="button" class="search__clear" aria-label="${t('common.clear')}">${raw(icon('x'))}</button>
      </div>
      <div class="chip-row notes__filters" data-role="filters" style="margin-bottom:10px"></div>
      <div class="chip-row notes__tags" data-role="tags"></div>
      <div class="notes__meta" data-role="meta"></div>
      <div data-role="grid"></div>
    </div>`
  );
  view.appendChild(container);

  const selbar = el('<div class="selbar" data-role="selbar"></div>');
  view.appendChild(selbar);

  const fab = el(
    html`<button type="button" class="fab" data-act="new" aria-label="${t('notes.editor.new')}">${raw(icon('plus'))}</button>`
  );
  view.appendChild(fab);

  /* 搜索 */
  const searchBox = container.querySelector('[data-role="search"]');
  const searchInput = searchBox.querySelector('input');
  const applySearch = debounce(() => {
    query = searchInput.value;
    searchBox.classList.toggle('has-value', !!query);
    renderMeta();
    renderGrid();
  }, 120);
  searchInput.addEventListener('input', applySearch);
  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      searchInput.value = '';
      query = '';
      applySearch.cancel();
      searchBox.classList.remove('has-value');
      renderMeta();
      renderGrid();
    }
  });
  searchBox.querySelector('.search__clear').addEventListener('click', () => {
    searchInput.value = '';
    query = '';
    searchBox.classList.remove('has-value');
    renderMeta();
    renderGrid();
    searchInput.focus();
  });

  /* 筛选与标签 */
  container.querySelector('[data-role="filters"]').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-filter]');
    if (!chip) return;
    filter = chip.dataset.filter;
    try {
      localStorage.setItem(FILTER_KEY, filter);
    } catch (err) {
      /* ignore */
    }
    activeTag = null;
    selected = new Set();
    render();
  });

  container.querySelector('[data-role="tags"]').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-tag]');
    if (!chip) return;
    const tag = chip.dataset.tag || null;
    activeTag = tag === activeTag ? null : tag;
    renderTagsRow();
    renderMeta();
    renderGrid();
  });

  /* 卡片点击 / 长按多选 */
  const grid = container.querySelector('[data-role="grid"]');
  let pressTimer = null;
  let pressId = null;
  let moved = false;

  const clearPress = () => {
    clearTimeout(pressTimer);
    pressTimer = null;
    pressId = null;
  };

  grid.addEventListener('pointerdown', (e) => {
    const card = e.target.closest('.note');
    if (!card || selectMode) return;
    moved = false;
    pressId = card.dataset.id;
    pressTimer = setTimeout(() => {
      if (!pressId || moved) return;
      selectMode = true;
      selected = new Set([pressId]);
      haptic('medium');
      render();
      clearPress();
    }, 480);
  });
  grid.addEventListener('pointermove', (e) => {
    if (pressTimer && Math.abs(e.movementX) + Math.abs(e.movementY) > 6) {
      moved = true;
      clearPress();
    }
  });
  grid.addEventListener('pointerup', clearPress);
  grid.addEventListener('pointercancel', clearPress);
  grid.addEventListener('contextmenu', (e) => {
    if (e.target.closest('.note')) e.preventDefault();
  });

  grid.addEventListener('click', (e) => {
    const card = e.target.closest('.note');
    if (!card) return;
    const id = card.dataset.id;
    if (selectMode) {
      toggleSelect(id);
      return;
    }
    const note = notes.get().find((n) => n.id === id);
    if (note) openEditor(note);
  });

  /* meta 里的操作 */
  container.querySelector('[data-role="meta"]').addEventListener('click', async (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'select-all') {
      const all = visibleNotes().map((n) => n.id);
      const every = all.every((id) => selected.has(id));
      selected = every ? new Set() : new Set(all);
      render();
    } else if (act === 'empty-trash') {
      const ids = notes.get().filter((n) => n.deleted).map((n) => n.id);
      if (!ids.length) return;
      const ok = await confirmDialog({
        title: t('notes.emptyTrash.title'),
        desc: t('notes.emptyTrash.desc', { n: ids.length }),
        confirmText: t('notes.deleteForever'),
        danger: true
      });
      if (!ok) return;
      await noteOps.removeMany(ids);
      toast(t('notes.deleted'));
    }
  });

  /* 多选工具条 */
  selbar.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-sel]');
    if (btn) bulkAction(btn.dataset.sel);
  });

  fab.addEventListener('click', () => openEditor(null));

  bindHeroScroll(view);
  render();

  unsubscribe = notes.subscribe(() => render());
  listen('lang:changed', () => {
    hero.setTitle(t('notes.title'));
    hero.setSub(t('notes.sub'));
    render();
    refreshThemeIcons();
  });

  return { render, openNew: () => openEditor(null) };
}

export function unmountNotes() {
  if (unsubscribe) unsubscribe();
  unsubscribe = null;
  root = null;
}
