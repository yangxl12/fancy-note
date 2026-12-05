// =========================================================
// 每日一言：每日展示 / 收藏 / 分类浏览 / 搜索
// =========================================================

import { favorites, favOps } from '../core/repo.js';
import { QUOTES, QUOTE_BY_ID, CATEGORIES, quotesByCategory, categoryCount } from '../data/quotes.js';
import { t, getLang, pick } from '../core/i18n.js';
import { icon } from '../ui/icons.js';
import { el, html, raw, esc } from '../core/dom.js';
import { hashString, dayKey, highlight } from '../core/utils.js';
import { openSheet } from '../ui/sheet.js';
import { toast } from '../ui/toast.js';
import { emptyState } from '../ui/empty.js';
import { createHero, themeAction, bindHeroScroll, refreshThemeIcons } from '../ui/view.js';
import { haptic } from '../core/haptics.js';
import { listen } from '../core/store.js';
import { openAI } from './ai.js';

const DAILY_KEY = 'fn.daily';
const TABS = ['today', 'browse', 'fav'];

let root = null;
let tab = 'today';
let cat = 'all';
let query = '';
let daily = loadDaily();
let unsubscribe = null;

/* ---------------- 每日状态 ---------------- */

function loadDaily() {
  const today = dayKey();
  try {
    const saved = JSON.parse(localStorage.getItem(DAILY_KEY) || 'null');
    if (saved && saved.day === today) return saved;
  } catch (e) {
    /* ignore */
  }
  return { day: today, offset: 0, read: [] };
}

function saveDaily() {
  try {
    localStorage.setItem(DAILY_KEY, JSON.stringify(daily));
  } catch (e) {
    /* ignore */
  }
}

function todayQuote() {
  const idx = hashString(`${daily.day}#${daily.offset}`) % QUOTES.length;
  return QUOTES[idx];
}

function markRead(id) {
  if (!daily.read.includes(id)) {
    daily.read.push(id);
    saveDaily();
  }
}

function isFav(id) {
  return favorites.get().some((f) => f.id === id);
}

/* ---------------- 文案 ---------------- */

function quoteText(q) {
  return pick({ zh: q.zh, en: q.en });
}

function quoteBy(q) {
  const author = pick(q.author);
  const work = pick(q.work);
  return work ? `${author} · ${work}` : author;
}

/* ---------------- 渲染 ---------------- */

function cardHTML(q) {
  const fav = isFav(q.id);
  return html`<article class="quote-card" data-role="card">
    <div class="quote-card__mark" aria-hidden="true">“</div>
    <blockquote class="quote-card__text" data-role="qtext">${quoteText(q)}</blockquote>
    <div class="quote-card__by">
      <div>
        <div class="quote-card__author">${pick(q.author)}</div>
        <div class="quote-card__work">${pick(q.work)}</div>
      </div>
      <span class="quote-card__sep"></span>
      <span class="tag">${t(`daily.cat.${q.cat}`)}</span>
    </div>
    <div class="quote-card__actions">
      <button type="button" class="iconbtn" data-act="another" aria-label="${t('daily.another')}">${raw(icon('refresh'))}</button>
      <button type="button" class="iconbtn${fav ? ' is-on' : ''}" data-act="fav" aria-label="${fav ? t('daily.unfav') : t('daily.fav')}">${raw(icon(fav ? 'star-filled' : 'star'))}</button>
      <button type="button" class="iconbtn" data-act="share" aria-label="${t('daily.share')}">${raw(icon('share'))}</button>
      <span style="flex:1"></span>
      <button type="button" class="btn btn--ai btn--sm" data-act="explain">${raw(icon('sparkle'))}<span>${t('daily.explain')}</span></button>
    </div>
  </article>`;
}

function itemHTML(q) {
  const fav = isFav(q.id);
  return html`<div class="quote-item">
    <button type="button" class="quote-item__open" data-act="open" data-id="${q.id}">
      <p class="quote-item__text">${raw(highlight(quoteText(q), query, esc))}</p>
      <p class="quote-item__by">
        <span>${raw(highlight(pick(q.author), query, esc))}</span>
        <span class="tag">${t(`daily.cat.${q.cat}`)}</span>
      </p>
    </button>
    <button type="button" class="iconbtn iconbtn--sm quote-item__fav${fav ? ' is-on' : ''}" data-act="fav" data-id="${q.id}" aria-label="${fav ? t('daily.unfav') : t('daily.fav')}">
      ${raw(icon(fav ? 'star-filled' : 'star'))}
    </button>
  </div>`;
}

function renderTabs() {
  const box = root.querySelector('[data-role="tabs"]');
  box.style.setProperty('--seg-count', TABS.length);
  box.style.setProperty('--seg-index', TABS.indexOf(tab));
  box.innerHTML =
    '<span class="segmented__thumb"></span>' +
    TABS.map(
      (id) =>
        html`<button type="button" class="segmented__btn${id === tab ? ' is-active' : ''}" data-tab="${id}">${t(`daily.tabs.${id}`)}</button>`
    ).join('');
}

function renderToday() {
  const q = todayQuote();
  const d = new Date();
  const lang = getLang();
  const monthText =
    lang === 'zh'
      ? `${d.getMonth() + 1} 月<br>${['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'][d.getDay()]}`
      : `${d.toLocaleDateString('en-US', { month: 'long' })}<br>${d.toLocaleDateString('en-US', { weekday: 'long' })}`;

  const panel = root.querySelector('[data-role="panel"]');
  panel.innerHTML = html`
    <div class="daily__date">
      <div class="daily__date-num num">${String(d.getDate()).padStart(2, '0')}</div>
      <div class="daily__date-text">${raw(monthText)}</div>
      <span style="flex:1"></span>
      <span class="tag tag--gold">${raw(icon('spark'))}${t('daily.streak', { n: daily.read.length })}</span>
    </div>
    <div class="daily__card" data-role="cardwrap">${raw(cardHTML(q))}</div>
    <div class="section">
      <div class="section__head"><h2 class="section__title">${t('daily.theme.all')}</h2></div>
      <div class="daily__themes">
        ${raw(
          CATEGORIES.map(
            (c) => html`<button type="button" class="theme-card" data-theme-id="${c.id}">
              <span class="theme-card__icon">${raw(icon(c.icon))}</span>
              <span class="theme-card__name">${t(`daily.cat.${c.id}`)}</span>
              <span class="theme-card__desc">${t(`daily.cat.${c.id}.desc`)}</span>
              <span class="theme-card__count">${categoryCount(c.id)}</span>
            </button>`
          ).join('')
        )}
      </div>
    </div>
  `;
  markRead(q.id);
}

function renderBrowse() {
  const panel = root.querySelector('[data-role="panel"]');
  const q = query.trim().toLowerCase();
  const list = quotesByCategory(cat).filter((item) => {
    if (!q) return true;
    return (
      item.zh.toLowerCase().includes(q) ||
      item.en.toLowerCase().includes(q) ||
      pick(item.author).toLowerCase().includes(q) ||
      item.author.en.toLowerCase().includes(q) ||
      t(`daily.cat.${item.cat}`).toLowerCase().includes(q)
    );
  });

  panel.innerHTML = html`
    <div class="search" data-role="search" style="margin-bottom:12px">
      ${raw(icon('search'))}
      <input type="search" value="${query}" placeholder="${t('daily.search.placeholder')}" aria-label="${t('daily.search.placeholder')}" autocomplete="off">
      <button type="button" class="search__clear" aria-label="${t('common.clear')}">${raw(icon('x'))}</button>
    </div>
    <div class="chip-row" data-role="cats" style="margin-bottom:14px">
      <button type="button" class="chip${cat === 'all' ? ' is-active' : ''}" data-cat="all"><span>${t('daily.theme.all')}</span><span class="chip__count">${QUOTES.length}</span></button>
      ${raw(
        CATEGORIES.map(
          (c) => html`<button type="button" class="chip${cat === c.id ? ' is-active' : ''}" data-cat="${c.id}"><span>${t(`daily.cat.${c.id}`)}</span><span class="chip__count">${categoryCount(c.id)}</span></button>`
        ).join('')
      )}
    </div>
    <div data-role="browse-list"></div>
  `;

  const box = panel.querySelector('[data-role="browse-list"]');
  const searchBox = panel.querySelector('[data-role="search"]');
  searchBox.classList.toggle('has-value', !!query);
  const input = searchBox.querySelector('input');

  const paint = () => {
    if (!list.length) {
      box.innerHTML = '';
      box.appendChild(
        emptyState({ art: 'search', title: t('daily.empty.search.title'), desc: t('daily.empty.search.desc') })
      );
    } else {
      box.innerHTML = html`<div class="daily__list">${raw(list.map(itemHTML).join(''))}</div>`;
    }
  };
  paint();

  // 搜索：只重绘列表，保留输入焦点
  input.addEventListener('input', () => {
    query = input.value;
    searchBox.classList.toggle('has-value', !!query);
    const needle = query.trim().toLowerCase();
    const next = quotesByCategory(cat).filter((item) => {
      if (!needle) return true;
      return (
        item.zh.toLowerCase().includes(needle) ||
        item.en.toLowerCase().includes(needle) ||
        pick(item.author).toLowerCase().includes(needle) ||
        item.author.en.toLowerCase().includes(needle) ||
        t(`daily.cat.${item.cat}`).toLowerCase().includes(needle)
      );
    });
    if (!next.length) {
      box.innerHTML = '';
      box.appendChild(
        emptyState({ art: 'search', title: t('daily.empty.search.title'), desc: t('daily.empty.search.desc') })
      );
    } else {
      box.innerHTML = html`<div class="daily__list">${raw(next.map(itemHTML).join(''))}</div>`;
    }
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      input.value = '';
      query = '';
      input.dispatchEvent(new Event('input'));
    }
  });
  searchBox.querySelector('.search__clear').addEventListener('click', () => {
    input.value = '';
    query = '';
    input.dispatchEvent(new Event('input'));
    input.focus();
  });

  panel.querySelector('[data-role="cats"]').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-cat]');
    if (!chip) return;
    cat = chip.dataset.cat;
    renderBrowse();
  });
}

function renderFav() {
  const panel = root.querySelector('[data-role="panel"]');
  const list = favorites
    .get()
    .map((f) => QUOTE_BY_ID[f.id])
    .filter(Boolean)
    .filter((item) => {
      const q = query.trim().toLowerCase();
      if (!q) return true;
      return item.zh.toLowerCase().includes(q) || item.en.toLowerCase().includes(q);
    });

  panel.innerHTML = '';
  if (!list.length) {
    panel.appendChild(
      emptyState({ art: 'star', title: t('daily.empty.fav.title'), desc: t('daily.empty.fav.desc') })
    );
    return;
  }
  panel.appendChild(
    el(html`<div class="daily__list">${raw(list.map(itemHTML).join(''))}</div>`)
  );
}

function renderPanel() {
  if (tab === 'today') renderToday();
  else if (tab === 'browse') renderBrowse();
  else renderFav();
}

function render() {
  if (!root) return;
  renderTabs();
  renderPanel();
}

/* ---------------- 交互 ---------------- */

function setTab(next) {
  if (!TABS.includes(next) || next === tab) return;
  tab = next;
  if (next !== 'browse') query = '';
  render();
}

async function toggleFav(id, btn) {
  const added = await favOps.toggle(id);
  haptic(added ? 'success' : 'light');
  toast(added ? t('daily.favAdded') : t('daily.favRemoved'), { duration: 1500 });
  if (btn) {
    btn.classList.toggle('is-on', added);
    btn.innerHTML = icon(added ? 'star-filled' : 'star');
    btn.setAttribute('aria-label', added ? t('daily.unfav') : t('daily.fav'));
  }
  if (tab === 'fav') renderFav();
}

async function copyQuote(q) {
  const text = `${quoteText(q)}\n—— ${quoteBy(q)}`;
  try {
    await navigator.clipboard.writeText(text);
    toast(t('daily.copied'));
  } catch (e) {
    // 降级：临时 textarea
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      toast(t('daily.copied'));
    } catch (err) {
      toast(t('common.retry'), { type: 'error' });
    }
    ta.remove();
  }
}

async function shareQuote(q) {
  const text = `${quoteText(q)}\n—— ${quoteBy(q)}`;
  if (navigator.share) {
    try {
      await navigator.share({ title: t('app.full'), text });
      return;
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }
  copyQuote(q);
}

function anotherQuote() {
  const wrap = root.querySelector('[data-role="cardwrap"]');
  daily.offset += 1;
  saveDaily();
  const q = todayQuote();
  markRead(q.id);
  if (!wrap) {
    render();
    return;
  }
  const card = wrap.querySelector('.quote-card');
  card.classList.add('is-leaving');
  card.style.transition = 'opacity 180ms ease, transform 180ms ease';
  card.style.opacity = '0';
  card.style.transform = 'translate3d(0,-8px,0)';
  haptic('light');
  setTimeout(() => {
    wrap.innerHTML = cardHTML(q);
    const fresh = wrap.querySelector('.quote-card');
    fresh.classList.add('swap');
    const streak = root.querySelector('.daily__date .tag');
    if (streak) streak.lastChild.textContent = t('daily.streak', { n: daily.read.length });
  }, 190);
}

function openQuote(q) {
  markRead(q.id);
  const fav = isFav(q.id);
  const body = el(
    html`<div>
      <div class="quote-card quote-card--plain">
        <div class="quote-card__mark">“</div>
        <blockquote class="quote-card__text">${quoteText(q)}</blockquote>
        <div class="quote-card__by">
          <div>
            <div class="quote-card__author">${pick(q.author)}</div>
            <div class="quote-card__work">${pick(q.work)}</div>
          </div>
          <span class="quote-card__sep"></span>
          <span class="tag">${t(`daily.cat.${q.cat}`)}</span>
        </div>
      </div>
      <div class="callout" style="margin-top:14px">
        ${raw(icon('info'))}
        <span>${t(`daily.cat.${q.cat}.desc`)}</span>
      </div>
    </div>`
  );

  const footer = el(
    html`<div style="display:flex;gap:8px;width:100%">
      <button type="button" class="btn btn--soft btn--sm" data-role="fav">${raw(icon(fav ? 'star-filled' : 'star'))}<span>${fav ? t('daily.unfav') : t('daily.fav')}</span></button>
      <button type="button" class="btn btn--soft btn--sm" data-role="copy">${raw(icon('copy'))}<span>${t('daily.copy')}</span></button>
      <span style="flex:1"></span>
      <button type="button" class="btn btn--ai btn--sm" data-role="explain">${raw(icon('sparkle'))}<span>${t('daily.explain')}</span></button>
    </div>`
  );

  const sheet = openSheet({ title: t('daily.detail'), body, footer });

  const favBtn = footer.querySelector('[data-role="fav"]');
  favBtn.addEventListener('click', async () => {
    const added = await favOps.toggle(q.id);
    favBtn.innerHTML = `${icon(added ? 'star-filled' : 'star')}<span>${added ? t('daily.unfav') : t('daily.fav')}</span>`;
    toast(added ? t('daily.favAdded') : t('daily.favRemoved'), { duration: 1500 });
    render();
  });
  footer.querySelector('[data-role="copy"]').addEventListener('click', () => copyQuote(q));
  footer.querySelector('[data-role="explain"]').addEventListener('click', () => {
    openAI({ kind: 'explain', quote: q });
  });

  return sheet;
}

/* ---------------- 挂载 ---------------- */

export function mountQuotes(view) {
  root = view;
  daily = loadDaily();

  const hero = createHero({
    title: t('daily.title'),
    sub: t('daily.sub'),
    actions: [themeAction()]
  });
  view.innerHTML = '';
  view.appendChild(hero.el);

  const container = el(
    html`<div class="container">
      <div class="segmented daily__tabs" data-role="tabs" role="tablist"></div>
      <div data-role="panel"></div>
    </div>`
  );
  view.appendChild(container);

  container.querySelector('[data-role="tabs"]').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-tab]');
    if (btn) setTab(btn.dataset.tab);
  });

  // 面板内所有动作统一委托
  container.addEventListener('click', (e) => {
    const actBtn = e.target.closest('[data-act]');
    if (!actBtn) return;
    const act = actBtn.dataset.act;
    if (act === 'another') anotherQuote();
    else if (act === 'fav') toggleFav(actBtn.dataset.id || todayQuote().id, actBtn);
    else if (act === 'share') shareQuote(todayQuote());
    else if (act === 'explain') openAI({ kind: 'explain', quote: todayQuote() });
    else if (act === 'open') {
      const q = QUOTE_BY_ID[actBtn.dataset.id];
      if (q) openQuote(q);
    }
  });

  container.addEventListener('click', (e) => {
    const theme = e.target.closest('[data-theme-id]');
    if (!theme) return;
    cat = theme.dataset.themeId;
    tab = 'browse';
    render();
    view.scrollTo({ top: 0, behavior: 'smooth' });
  });

  bindHeroScroll(view);
  render();

  unsubscribe = favorites.subscribe(() => {
    if (tab === 'fav') renderFav();
  });
  listen('lang:changed', () => {
    hero.setTitle(t('daily.title'));
    hero.setSub(t('daily.sub'));
    render();
    refreshThemeIcons();
  });

  return { render, setTab };
}

export function unmountQuotes() {
  if (unsubscribe) unsubscribe();
  unsubscribe = null;
  root = null;
}
