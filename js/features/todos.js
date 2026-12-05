// =========================================================
// 待办：新增 / 编辑 / 完成 / 删除 / 筛选 / 本地持久化
// =========================================================

import { todos, todoOps } from '../core/repo.js';
import { t, getLang } from '../core/i18n.js';
import { icon } from '../ui/icons.js';
import { el, html, raw, esc, animateOut } from '../core/dom.js';
import {
  startOfDay,
  describeDue,
  formatLongDate,
  toDateInput,
  fromDateInput
} from '../core/utils.js';
import { openSheet } from '../ui/sheet.js';
import { toast } from '../ui/toast.js';
import { confirmDialog } from '../ui/dialog.js';
import { emptyState } from '../ui/empty.js';
import { createTagEditor, renderTags } from '../ui/tags.js';
import { createHero, themeAction, bindHeroScroll, refreshThemeIcons } from '../ui/view.js';
import { haptic } from '../core/haptics.js';
import { listen } from '../core/store.js';
import { openAI } from './ai.js';

const FILTER_KEY = 'fn.tasks.filter';
const FILTERS = ['all', 'active', 'today', 'important', 'done'];
const ACTIONS_W = 152;
const RING_C = 2 * Math.PI * 26;

let root = null;
let filter = 'all';
let freshIds = new Set();
let unsubscribe = null;
/** 动画进行中暂停订阅重绘，避免打断过渡 */
let suspend = false;

/* ---------------- 数据整理 ---------------- */

function matches(item, f = filter) {
  switch (f) {
    case 'active':
      return !item.done;
    case 'today':
      return !item.done && item.due && startOfDay(item.due) <= startOfDay();
    case 'important':
      return !item.done && item.priority === 1;
    case 'done':
      return item.done;
    default:
      return true;
  }
}

function groupOf(item) {
  if (item.done) return 'done';
  if (!item.due) return 'nodue';
  const day = startOfDay(item.due);
  const today = startOfDay();
  if (day < today) return 'overdue';
  if (day === today) return 'today';
  if (day - today <= 7 * 86400000) return 'upcoming';
  return 'later';
}

const GROUP_ORDER = ['overdue', 'today', 'upcoming', 'later', 'nodue', 'done'];

function sortItems(a, b) {
  if (a.done !== b.done) return a.done ? 1 : -1;
  if (a.done) return (b.completedAt || 0) - (a.completedAt || 0);
  if (a.priority !== b.priority) return a.priority - b.priority;
  if (a.due && b.due && a.due !== b.due) return a.due - b.due;
  if (a.due && !b.due) return -1;
  if (!a.due && b.due) return 1;
  return b.createdAt - a.createdAt;
}

function countFor(f) {
  return todos.get().filter((x) => matches(x, f)).length;
}

/* ---------------- 渲染 ---------------- */

function rowHTML(item, index) {
  const due = item.due ? describeDue(item.due, getLang()) : null;
  const isFresh = freshIds.has(item.id);
  return html`<li class="todo${item.done ? ' is-done' : ''}${isFresh ? ' enter' : ''}" data-id="${item.id}" style="--i:${Math.min(index, 8)}">
    <div class="todo__actions">
      <button type="button" class="todo__action todo__action--done" data-act="toggle" aria-label="${t('common.done')}">${raw(icon('check'))}</button>
      <button type="button" class="todo__action todo__action--delete" data-act="delete" aria-label="${t('common.delete')}">${raw(icon('trash'))}</button>
    </div>
    <div class="todo__body">
      <button type="button" class="todo__check" data-act="toggle" role="checkbox" aria-checked="${item.done ? 'true' : 'false'}" aria-label="${item.title}">${raw(icon('check'))}</button>
      <div class="todo__main" data-act="edit">
        <p class="todo__title"><span class="todo__title-text">${item.title}</span></p>
        ${item.note ? html`<p class="todo__note clamp-2">${item.note}</p>` : ''}
        <div class="todo__meta">
          <span class="pri pri--${item.priority}"><i class="pri__flag"></i>${t(`tasks.pri.${item.priority}`)}</span>
          ${due
            ? raw(
                `<span class="due${due.state === 'over' ? ' due--over' : due.state === 'today' ? ' due--today' : ''}">${icon('calendar')}${esc(due.text)}</span>`
              )
            : ''}
          ${raw(renderTags(item.tags, 2))}
        </div>
      </div>
    </div>
  </li>`;
}

function renderGlance() {
  const all = todos.get();
  const open = all.filter((x) => !x.done);
  const done = all.length - open.length;
  const todayCount = open.filter((x) => x.due && startOfDay(x.due) <= startOfDay()).length;
  const overdue = open.filter((x) => x.due && startOfDay(x.due) < startOfDay()).length;
  const pct = all.length ? Math.round((done / all.length) * 100) : 0;

  const title =
    open.length === 0
      ? all.length
        ? t('tasks.glance.titleZero')
        : t('tasks.glance.clear')
      : t('tasks.glance.title', { n: open.length });
  const sub = all.length
    ? t('tasks.glance.sub', { p: pct, done, total: all.length })
    : t('tasks.glance.subEmpty');

  const glance = root.querySelector('[data-role="glance"]');
  const prevPct = Number(glance.dataset.pct ?? -1);
  glance.dataset.pct = pct;
  glance.innerHTML = html`
    <div class="ring">
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle class="ring__track" cx="32" cy="32" r="26"></circle>
        <circle class="ring__value" cx="32" cy="32" r="26" stroke-dasharray="${RING_C.toFixed(1)}" stroke-dashoffset="${(RING_C * (1 - pct / 100)).toFixed(1)}"></circle>
      </svg>
      <span class="ring__label num">${pct}%</span>
    </div>
    <div class="glance__main">
      <p class="glance__title">${title}</p>
      <p class="glance__sub">${sub}</p>
      <div class="glance__stats">
        <div><div class="stat__num">${open.length}</div><div class="stat__label">${t('tasks.stat.open')}</div></div>
        <div><div class="stat__num">${todayCount}</div><div class="stat__label">${t('tasks.stat.today')}</div></div>
        <div><div class="stat__num" style="${overdue ? 'color:var(--danger)' : ''}">${overdue}</div><div class="stat__label">${t('tasks.stat.overdue')}</div></div>
      </div>
    </div>
  `;
  if (prevPct >= 0 && prevPct !== pct) {
    const label = glance.querySelector('.ring__label');
    label.classList.remove('bump');
    void label.offsetWidth;
    label.classList.add('bump');
  }
}

function renderFilters() {
  const box = root.querySelector('[data-role="filters"]');
  box.innerHTML = FILTERS.map(
    (f) => html`<button type="button" class="chip${f === filter ? ' is-active' : ''}" data-filter="${f}">
      <span>${t(`tasks.filter.${f}`)}</span><span class="chip__count">${countFor(f)}</span>
    </button>`
  ).join('');
}

function renderList() {
  const box = root.querySelector('[data-role="list"]');
  const items = todos.get().filter((x) => matches(x)).sort(sortItems);

  const foot = root.querySelector('[data-role="foot"]');
  const hasDone = todos.get().some((x) => x.done);
  foot.hidden = !(hasDone && (filter === 'all' || filter === 'done'));

  if (!items.length) {
    const key = filter;
    const art = key === 'done' ? 'inbox' : key === 'important' ? 'star' : 'tasks';
    box.innerHTML = '';
    box.appendChild(
      emptyState({
        art,
        title: t(`tasks.empty.${key}.title`),
        desc: t(`tasks.empty.${key}.desc`),
        action: key === 'all' || key === 'today' ? t('tasks.ai') : '',
        iconName: 'sparkle',
        onAction: () => openAI({ kind: 'suggest' })
      })
    );
    freshIds.clear();
    return;
  }

  const groups = new Map();
  for (const item of items) {
    const g = groupOf(item);
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(item);
  }

  let index = 0;
  let markup = '';
  for (const g of GROUP_ORDER) {
    const list = groups.get(g);
    if (!list) continue;
    markup += html`<div class="group">
      <div class="group__label"><span>${t(`tasks.group.${g}`)}</span><span class="group__count">${list.length}</span></div>
      <ul class="todos">${raw(list.map((item) => rowHTML(item, index++)).join(''))}</ul>
    </div>`;
  }
  box.innerHTML = markup;
  freshIds.clear();
}

function render() {
  if (!root) return;
  renderGlance();
  renderFilters();
  renderList();
}

/* ---------------- 交互 ---------------- */

async function toggle(id, row) {
  const item = todos.get().find((x) => x.id === id);
  if (!item) return;
  const next = !item.done;
  suspend = true;
  await todoOps.toggle(id, next);
  haptic(next ? 'success' : 'light');
  toast(next ? t('tasks.completed') : t('tasks.reopened'), { duration: 1400 });

  // 行内即时反馈（不整表重绘，保证流畅）
  const live = todos.get().find((x) => x.id === id);
  const stillVisible = matches(live);
  const rowEl = row || root.querySelector(`.todo[data-id="${CSS.escape(id)}"]`);
  if (rowEl) {
    rowEl.classList.toggle('is-done', next);
    rowEl.querySelector('.todo__check')?.setAttribute('aria-checked', String(next));
  }
  if (!stillVisible && rowEl) {
    await animateOut(rowEl, 'collapse', 300);
  }
  suspend = false;
  render();
}

async function remove(id, row) {
  suspend = true;
  const item = await todoOps.remove(id);
  if (!item) {
    suspend = false;
    return;
  }
  haptic('warning');
  if (row && row.isConnected) {
    await animateOut(row, 'leave', 300);
  }
  suspend = false;
  render();
  toast(t('tasks.deleted'), {
    duration: 4200,
    action: { label: t('common.undo'), onClick: () => todoOps.restore(item) }
  });
}

function setFilter(f) {
  if (!FILTERS.includes(f) || f === filter) return;
  filter = f;
  try {
    localStorage.setItem(FILTER_KEY, f);
  } catch (e) {
    /* ignore */
  }
  const box = root.querySelector('[data-role="list"]');
  box.style.opacity = '0';
  box.style.transform = 'translate3d(0,6px,0)';
  box.style.transition = 'opacity 140ms ease, transform 140ms ease';
  requestAnimationFrame(() => {
    render();
    requestAnimationFrame(() => {
      box.style.opacity = '';
      box.style.transform = '';
      box.style.transition = '';
    });
  });
  root.querySelector('[data-role="filters"]').querySelectorAll('.chip').forEach((c) => {
    c.classList.toggle('is-active', c.dataset.filter === f);
  });
}

async function quickAdd(form) {
  const input = form.querySelector('input');
  const title = input.value.trim();
  if (!title) {
    form.classList.remove('shake');
    void form.offsetWidth;
    form.classList.add('shake');
    haptic('error');
    return;
  }
  // 先清空输入框，再异步落库：连续快速输入不会被后续的异步流程覆盖
  input.value = '';
  form.classList.remove('has-value');
  suspend = true;
  const created = await todoOps.create({ title });
  suspend = false;
  freshIds.add(created.id);
  haptic('success');
  toast(t('tasks.created'), { duration: 1200 });
  // 新条目在"全部/未完成"里置顶；若当前筛选看不到它，切回全部
  if (!matches(created)) setFilter('all');
  else render();
}
/* ---------------- 编辑抽屉 ---------------- */

function openTaskSheet(existing) {
  const isEdit = !!existing;
  const todo = existing || { title: '', note: '', priority: 2, due: null, tags: [] };
  const tagEditor = createTagEditor(todo.tags || []);
  const dateValue = toDateInput(todo.due);

  const body = el(
    html`<form class="stack" data-role="form" novalidate>
      <label class="field">
        <span class="field__label">${t('tasks.field.title')}</span>
        <input class="input" name="title" maxlength="200" placeholder="${t('tasks.placeholder.title')}" value="${todo.title}" autocomplete="off">
      </label>
      <label class="field">
        <span class="field__label">${t('tasks.field.note')}<span>${t('common.optional')}</span></span>
        <textarea class="textarea" name="note" rows="3" maxlength="2000" placeholder="${t('tasks.placeholder.note')}">${todo.note || ''}</textarea>
      </label>
      <div class="field">
        <span class="field__label">${t('tasks.field.priority')}</span>
        <div class="select-row" data-role="pri">
          ${raw(
            [1, 2, 3]
              .map(
                (p) =>
                  `<button type="button" class="choice${todo.priority === p ? ' is-active' : ''}" data-pri="${p}"><i class="choice__dot"></i>${esc(t(`tasks.pri.${p}`))}</button>`
              )
              .join('')
          )}
        </div>
      </div>
      <div class="field">
        <span class="field__label">${t('tasks.field.due')}</span>
        <div class="select-row" data-role="due-quick">
          <button type="button" class="choice" data-due="none">${t('tasks.due.none')}</button>
          <button type="button" class="choice" data-due="today">${t('tasks.due.today')}</button>
          <button type="button" class="choice" data-due="tomorrow">${t('tasks.due.tomorrow')}</button>
          <button type="button" class="choice" data-due="week">${t('tasks.due.nextweek')}</button>
        </div>
        <input class="input" type="date" name="due" value="${dateValue}" style="margin-top:8px" aria-label="${t('tasks.due.pick')}">
      </div>
      <div class="field">
        <span class="field__label">${t('tasks.field.tags')}<span>${t('common.optional')}</span></span>
        <div data-role="tags"></div>
      </div>
    </form>`
  );
  body.querySelector('[data-role="tags"]').appendChild(tagEditor.el);

  const footer = el(
    html`<div style="display:flex;gap:10px;width:100%">
      ${isEdit ? html`<button type="button" class="btn btn--danger" data-role="delete">${raw(icon('trash'))}<span>${t('common.delete')}</span></button>` : ''}
      <button type="button" class="btn btn--soft" data-role="cancel" style="flex:1">${t('common.cancel')}</button>
      <button type="button" class="btn btn--primary" data-role="save" style="flex:1.4">${t('common.save')}</button>
    </div>`
  );

  const sheet = openSheet({
    title: isEdit ? t('tasks.sheet.edit') : t('tasks.sheet.new'),
    body,
    footer
  });

  let priority = todo.priority || 2;
  const form = body; // body 本身就是 <form>
  const titleInput = form.elements.title;
  const dateInput = form.elements.due;

  const syncDueChips = () => {
    const value = dateInput.value;
    const today = toDateInput(Date.now());
    const tomorrow = toDateInput(Date.now() + 86400000);
    const week = toDateInput(Date.now() + 7 * 86400000);
    body.querySelectorAll('[data-due]').forEach((btn) => {
      const key = btn.dataset.due;
      const on =
        (key === 'none' && !value) ||
        (key === 'today' && value === today) ||
        (key === 'tomorrow' && value === tomorrow) ||
        (key === 'week' && value === week);
      btn.classList.toggle('is-active', on);
    });
  };
  syncDueChips();

  body.querySelector('[data-role="pri"]').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-pri]');
    if (!btn) return;
    priority = Number(btn.dataset.pri);
    body.querySelectorAll('[data-pri]').forEach((b) => b.classList.toggle('is-active', b === btn));
    haptic('light');
  });

  body.querySelector('[data-role="due-quick"]').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-due]');
    if (!btn) return;
    const key = btn.dataset.due;
    if (key === 'none') dateInput.value = '';
    else if (key === 'today') dateInput.value = toDateInput(Date.now());
    else if (key === 'tomorrow') dateInput.value = toDateInput(Date.now() + 86400000);
    else dateInput.value = toDateInput(Date.now() + 7 * 86400000);
    syncDueChips();
    haptic('light');
  });
  dateInput.addEventListener('change', syncDueChips);

  const save = async () => {
    const title = titleInput.value.trim();
    if (!title) {
      titleInput.classList.remove('shake');
      void titleInput.offsetWidth;
      titleInput.classList.add('shake');
      titleInput.focus();
      haptic('error');
      toast(t('tasks.empty.title.required'), { type: 'error' });
      return;
    }
    const payload = {
      title,
      note: form.elements.note.value.trim(),
      priority,
      due: fromDateInput(dateInput.value),
      tags: tagEditor.getTags()
    };
    if (isEdit) await todoOps.update(todo.id, payload);
    else {
      const created = await todoOps.create(payload);
      if (created) freshIds.add(created.id);
    }
    haptic('success');
    sheet.close();
    toast(isEdit ? t('notes.saved') : t('tasks.created'), { duration: 1400 });
    if (!isEdit && !matches({ ...payload, done: false })) setFilter('all');
  };

  footer.querySelector('[data-role="save"]').addEventListener('click', save);
  footer.querySelector('[data-role="cancel"]').addEventListener('click', () => sheet.close());
  footer.querySelector('[data-role="delete"]')?.addEventListener('click', async () => {
    sheet.close();
    await remove(todo.id);
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    save();
  });
  form.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.name === 'title') {
      e.preventDefault();
      save();
    }
  });

  setTimeout(() => titleInput.focus(), 220);
}

/* ---------------- 左滑手势 ---------------- */

function bindSwipe(list) {
  let drag = null;
  let suppressClick = false;

  const closeOthers = (except) => {
    list.querySelectorAll('.todo.is-open').forEach((row) => {
      if (row !== except) {
        row.classList.remove('is-open');
        row.querySelector('.todo__body').style.setProperty('--swipe', '0px');
      }
    });
  };

  const snap = (row, open) => {
    const body = row.querySelector('.todo__body');
    row.classList.remove('is-swiping');
    row.classList.toggle('is-open', open);
    body.style.setProperty('--swipe', open ? `-${ACTIONS_W}px` : '0px');
  };

  list.addEventListener('pointerdown', (e) => {
    const body = e.target.closest('.todo__body');
    if (!body || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const row = body.closest('.todo');
    drag = {
      body,
      row,
      x: e.clientX,
      y: e.clientY,
      base: row.classList.contains('is-open') ? -ACTIONS_W : 0,
      offset: row.classList.contains('is-open') ? -ACTIONS_W : 0,
      moved: false
    };
  });

  list.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!drag.moved) {
      if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 6) {
        drag = null;
        return;
      }
      if (Math.abs(dx) < 6) return;
      drag.moved = true;
      drag.row.classList.add('is-swiping');
      closeOthers(drag.row);
      if (e.pointerType !== 'mouse') {
        try {
          drag.body.setPointerCapture(e.pointerId);
        } catch (err) {
          /* 合成事件没有可捕获的指针，忽略 */
        }
      }
    }
    let offset = drag.base + dx;
    if (offset > 0) offset = offset * 0.25;
    if (offset < -ACTIONS_W) offset = -ACTIONS_W + (offset + ACTIONS_W) * 0.25;
    drag.offset = offset;
    drag.body.style.setProperty('--swipe', `${offset}px`);
  });

  const end = () => {
    if (!drag) return;
    const { row, moved, offset } = drag;
    drag = null;
    if (!moved) return;
    suppressClick = true;
    setTimeout(() => (suppressClick = false), 60);
    snap(row, offset < -ACTIONS_W * 0.45);
    haptic('light');
  };
  list.addEventListener('pointerup', end);
  list.addEventListener('pointercancel', end);

  // 点击别处收起
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.target.closest('.todo')) closeOthers(null);
    },
    { passive: true }
  );

  return { suppress: () => suppressClick, closeOthers };
}

/* ---------------- 挂载 ---------------- */

export function mountTodos(view) {
  root = view;
  try {
    const stored = localStorage.getItem(FILTER_KEY);
    if (FILTERS.includes(stored)) filter = stored;
  } catch (e) {
    /* ignore */
  }

  const hero = createHero({
    title: t('tasks.title'),
    eyebrow: formatLongDate(Date.now(), getLang()),
    sub: t('tasks.sub'),
    actions: [
      {
        act: 'ai',
        icon: 'sparkle',
        label: t('tasks.ai'),
        onClick: () => openAI({ kind: 'suggest' })
      },
      themeAction()
    ]
  });

  view.innerHTML = '';
  view.appendChild(hero.el);

  const container = el(
    html`<div class="container">
      <div class="glance tasks__glance" data-role="glance"></div>
      <form class="quickadd tasks__quick" data-role="quick" autocomplete="off">
        ${raw(icon('plus', 'quickadd__plus'))}
        <input type="text" maxlength="200" placeholder="${t('tasks.quick.placeholder')}" aria-label="${t('tasks.quick.placeholder')}">
        <button type="submit" class="quickadd__go" aria-label="${t('common.add')}">${raw(icon('arrow-up'))}</button>
      </form>
      <div class="chip-row tasks__filters" data-role="filters" role="tablist"></div>
      <div data-role="list"></div>
      <div class="tasks__foot" data-role="foot" hidden>
        <button type="button" class="btn btn--ghost btn--sm" data-act="clear-done">${raw(icon('trash'))}<span>${t('tasks.clearDone')}</span></button>
      </div>
    </div>`
  );
  view.appendChild(container);

  const fab = el(
    html`<button type="button" class="fab" data-act="new" aria-label="${t('tasks.sheet.new')}">${raw(icon('plus'))}</button>`
  );
  view.appendChild(fab);

  const swipe = bindSwipe(container.querySelector('[data-role="list"]'));

  // 快速添加
  const quick = container.querySelector('[data-role="quick"]');
  const quickInput = quick.querySelector('input');
  quickInput.addEventListener('input', () => {
    quick.classList.toggle('has-value', !!quickInput.value.trim());
  });
  quick.addEventListener('submit', (e) => {
    e.preventDefault();
    quickAdd(quick);
  });

  // 筛选
  container.querySelector('[data-role="filters"]').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-filter]');
    if (chip) setFilter(chip.dataset.filter);
  });

  // 列表动作
  const list = container.querySelector('[data-role="list"]');
  list.addEventListener('click', (e) => {
    if (swipe.suppress()) return;
    const row = e.target.closest('.todo');
    if (!row) return;
    const id = row.dataset.id;
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'toggle') {
      if (row.classList.contains('is-open')) {
        swipe.closeOthers(null);
        return;
      }
      toggle(id, row);
    } else if (act === 'delete') {
      swipe.closeOthers(null);
      remove(id, row);
    } else if (act === 'edit') {
      const item = todos.get().find((x) => x.id === id);
      if (item) openTaskSheet(item);
    }
  });

  // 清除已完成
  container.querySelector('[data-act="clear-done"]').addEventListener('click', async () => {
    const n = todos.get().filter((x) => x.done).length;
    if (!n) return;
    const ok = await confirmDialog({
      title: t('tasks.clearDone.confirm'),
      desc: t('tasks.clearDone.desc', { n }),
      confirmText: t('common.delete'),
      danger: true
    });
    if (!ok) return;
    await todoOps.clearDone();
    toast(t('tasks.cleared', { n }));
  });

  fab.addEventListener('click', () => openTaskSheet(null));

  // 滚动时收起左滑行
  view.addEventListener('scroll', () => swipe.closeOthers(null), { passive: true });

  bindHeroScroll(view);
  render();

  unsubscribe = todos.subscribe(() => {
    if (!suspend) render();
  });
  listen('lang:changed', () => {
    hero.setTitle(t('tasks.title'));
    hero.setSub(t('tasks.sub'));
    hero.setEyebrow(formatLongDate(Date.now(), getLang()));
    render();
    refreshThemeIcons();
  });

  return {
    render,
    openNew: () => openTaskSheet(null)
  };
}

export function unmountTodos() {
  if (unsubscribe) unsubscribe();
  unsubscribe = null;
  root = null;
}
