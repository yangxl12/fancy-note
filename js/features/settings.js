// =========================================================
// 我的：外观、AI、数据、版本更新与安装
// =========================================================

import { db } from '../core/db.js';
import { stats, exportAll, importAll, clearAll, todos, notes, favorites } from '../core/repo.js';
import { t, getLang, setLang } from '../core/i18n.js';
import { icon } from '../ui/icons.js';
import { el, html, raw } from '../core/dom.js';
import { openSheet } from '../ui/sheet.js';
import { toast } from '../ui/toast.js';
import { confirmDialog } from '../ui/dialog.js';
import { createHero, themeAction, bindHeroScroll, refreshThemeIcons } from '../ui/view.js';
import { haptic, setHaptics } from '../core/haptics.js';
import { getThemeMode, setThemeMode } from '../core/theme.js';
import { listen } from '../core/store.js';
import { formatBytes, formatRelative } from '../core/utils.js';
import { APP_VERSION, checkForUpdate, applyUpdate, lastChecked, canInstall, promptInstall, isStandalone, isIOS } from '../core/pwa.js';
import { openAISettings, hasKey, maskKey, getKey } from './ai.js';

const MOTION_KEY = 'fn.motion';
const HAPTICS_KEY = 'fn.haptics';

let root = null;
let updateState = { status: 'idle' };

/* ---------------- 偏好 ---------------- */

export function applyPrefs() {
  let motion = false;
  let hapticsOn = true;
  try {
    motion = localStorage.getItem(MOTION_KEY) === 'reduced';
    hapticsOn = localStorage.getItem(HAPTICS_KEY) !== 'off';
  } catch (e) {
    /* ignore */
  }
  document.documentElement.dataset.motion = motion ? 'reduced' : 'full';
  setHaptics(hapticsOn);
}

function rowHTML({ act, icon: iconName, tone = '', title, sub = '', value = '', chevron = true, switchId = '' }) {
  return html`<button type="button" class="row" data-act="${act}">
    <span class="row__icon ${tone}">${raw(icon(iconName))}</span>
    <span class="row__main">
      <span class="row__title">${title}</span>
      ${sub ? html`<span class="row__sub">${sub}</span>` : ''}
    </span>
    ${value ? html`<span class="row__value truncate">${value}</span>` : ''}
    ${switchId
      ? raw(`<span class="switch" role="switch" data-switch="${switchId}" aria-checked="false"></span>`)
      : chevron
        ? raw(`<span class="row__chev">${icon('chevron-right')}</span>`)
        : ''}
  </button>`;
}

function renderStats() {
  const s = stats();
  const box = root.querySelector('[data-role="stats"]');
  box.innerHTML = html`
    <div class="me__stat"><div class="me__stat-num">${s.openTasks}</div><div class="me__stat-label">${t('me.stats.tasks')}</div></div>
    <div class="me__stat"><div class="me__stat-num">${s.notes}</div><div class="me__stat-label">${t('me.stats.notes')}</div></div>
    <div class="me__stat"><div class="me__stat-num">${s.favorites}</div><div class="me__stat-label">${t('me.stats.favs')}</div></div>
  `;
}

function renderVersion() {
  const box = root.querySelector('[data-role="version"]');
  const last = lastChecked();
  let stateText = last ? t('me.lastChecked', { t: formatRelative(last, getLang()) }) : t('me.neverChecked');
  let btnLabel = t('me.checkUpdate');
  let btnCls = 'btn--soft';
  let stateCls = '';

  if (updateState.status === 'checking') {
    stateText = t('me.checking');
    btnLabel = t('me.checking');
  } else if (updateState.status === 'latest') {
    stateText = t('me.upToDate');
  } else if (updateState.status === 'update') {
    stateText = t('me.updateFound', { v: updateState.remote });
    btnLabel = t('me.updateNow');
    btnCls = 'btn--accent';
    stateCls = 'is-new';
  } else if (updateState.status === 'offline') {
    stateText = t('me.updateFail');
  } else if (updateState.status === 'error') {
    stateText = t('me.updateFail');
  }

  box.innerHTML = html`
    <span class="row__icon row__icon--accent">${raw(icon(updateState.status === 'update' ? 'download' : 'refresh'))}</span>
    <span style="flex:1;min-width:0">
      <span class="version__num">v${APP_VERSION}</span>
      <span class="version__state ${stateCls}" data-role="vstate">${stateText}</span>
    </span>
    <button type="button" class="btn ${btnCls} btn--sm${updateState.status === 'checking' ? ' is-loading' : ''}" data-act="${updateState.status === 'update' ? 'apply-update' : 'check-update'}">
      ${updateState.status === 'checking' ? '' : raw(icon(updateState.status === 'update' ? 'download' : 'refresh'))}
      <span>${btnLabel}</span>
    </button>
  `;
}

function renderInstall() {
  const box = root.querySelector('[data-role="install"]');
  if (isStandalone()) {
    box.innerHTML = '';
    return;
  }
  if (canInstall()) {
    box.innerHTML = rowHTML({
      act: 'install',
      icon: 'phone',
      tone: 'row__icon--accent',
      title: t('me.install'),
      sub: t('me.install.desc')
    });
    return;
  }
  if (isIOS()) {
    box.innerHTML = rowHTML({
      act: 'ios-install',
      icon: 'share',
      tone: 'row__icon--accent',
      title: t('me.iosInstall.title'),
      sub: t('me.iosInstall.desc'),
      chevron: false
    });
    return;
  }
  box.innerHTML = '';
}

function renderAI() {
  const box = root.querySelector('[data-role="ai-row"]');
  box.innerHTML = rowHTML({
    act: 'ai-config',
    icon: 'sparkle',
    tone: 'row__icon--ai',
    title: t('me.ai.config'),
    sub: t('me.ai.config.desc'),
    value: hasKey() ? maskKey(getKey()) : t('common.none')
  });
}

function renderStorage() {
  const box = root.querySelector('[data-role="storage-row"]');
  db.estimate().then(({ usage }) => {
    if (!box) return;
    box.innerHTML = rowHTML({
      act: 'storage',
      icon: 'inbox',
      title: t('me.storage'),
      sub: t('me.storage.desc', { size: formatBytes(usage) }),
      chevron: false
    });
  });
}

function renderRows() {
  const box = root.querySelector('[data-role="rows"]');
  const motionReduced = document.documentElement.dataset.motion === 'reduced';
  let hapticsOn = true;
  try {
    hapticsOn = localStorage.getItem(HAPTICS_KEY) !== 'off';
  } catch (e) {
    /* ignore */
  }

  box.innerHTML = html`
    <div class="section">
      <div class="section__head"><h2 class="section__title">${t('me.appearance')}</h2></div>
      <div class="list">
        ${raw(rowHTML({ act: 'theme', icon: 'sun', title: t('me.theme'), value: t(`me.theme.${getThemeMode()}`) }))}
        ${raw(rowHTML({ act: 'lang', icon: 'globe', title: t('me.language'), value: t(`me.lang.${getLang()}`) }))}
        ${raw(rowHTML({ act: 'motion', icon: 'bolt', title: t('me.motion'), sub: t('me.motion.desc'), switchId: 'motion', chevron: false }))}
        ${raw(rowHTML({ act: 'haptics', icon: 'phone', title: t('me.haptics'), sub: t('me.haptics.desc'), switchId: 'haptics', chevron: false }))}
      </div>
    </div>

    <div class="section">
      <div class="section__head"><h2 class="section__title">${t('me.ai.section')}</h2></div>
      <div class="list" data-role="ai-row"></div>
    </div>

    <div class="section">
      <div class="section__head"><h2 class="section__title">${t('me.data.section')}</h2></div>
      <div class="list">
        ${raw(rowHTML({ act: 'export', icon: 'download', tone: 'row__icon--ok', title: t('me.export'), sub: t('me.export.desc') }))}
        ${raw(rowHTML({ act: 'import', icon: 'upload', title: t('me.import'), sub: t('me.import.desc') }))}
        <div data-role="storage-row"></div>
        ${raw(rowHTML({ act: 'clear', icon: 'trash', tone: 'row__icon--accent', title: t('me.clearAll'), chevron: false }))}
      </div>
    </div>

    <div class="section">
      <div class="section__head"><h2 class="section__title">${t('me.about.section')}</h2></div>
      <div class="list" data-role="install"></div>
    </div>

    <div class="me__about">
      <div class="serif">${t('app.tagline')}</div>
      <div>${t('me.about.line')}</div>
      <div>Fancy Note · v${APP_VERSION}</div>
    </div>
  `;

  const motionSw = box.querySelector('[data-switch="motion"]');
  motionSw.setAttribute('aria-checked', String(motionReduced));
  const hapticsSw = box.querySelector('[data-switch="haptics"]');
  hapticsSw.setAttribute('aria-checked', String(hapticsOn));

  renderAI();
  renderStorage();
  renderInstall();
}

function render() {
  if (!root) return;
  renderStats();
  renderVersion();
  renderRows();
}

/* ---------------- 选择器抽屉 ---------------- */

function choiceSheet({ title, options, value, onPick }) {
  const body = el('<div class="list"></div>');
  const paint = (current) => {
    body.innerHTML = options
      .map(
        (o) => html`<button type="button" class="row" data-value="${o.value}">
          <span class="row__main"><span class="row__title">${o.label}</span>${o.desc ? html`<span class="row__sub">${o.desc}</span>` : ''}</span>
          <span class="row__chev" style="color:${o.value === current ? 'var(--accent)' : 'transparent'}">${raw(icon('check'))}</span>
        </button>`
      )
      .join('');
  };
  paint(value);
  const sheet = openSheet({ title, body });
  body.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-value]');
    if (!btn) return;
    const picked = btn.dataset.value;
    paint(picked);
    onPick(picked);
    haptic('light');
    setTimeout(() => sheet.close(), 160);
  });
  return sheet;
}

/* ---------------- 动作 ---------------- */

async function doCheckUpdate(fromHero) {
  if (updateState.status === 'checking') return;
  updateState = { status: 'checking' };
  renderVersion();
  const res = await checkForUpdate();
  updateState = res.status === 'update' ? { status: 'update', remote: res.remote } : { status: res.status };
  renderVersion();

  if (res.status === 'update') {
    haptic('success');
    toast(t('pwa.updateToast'), {
      type: 'info',
      iconName: 'download',
      duration: 8000,
      action: { label: t('me.updateNow'), onClick: () => applyUpdate() }
    });
  } else if (res.status === 'latest') {
    toast(t('me.upToDate'));
  } else if (res.status === 'offline') {
    toast(t('common.offline'), { type: 'info', iconName: 'cloud-off' });
  } else {
    toast(t('me.updateFail'), { type: 'error' });
  }
}

async function doExport() {
  const data = await exportAll();
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `fancy-note-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast(t('me.exported'));
}

function doImport() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'application/json,.json';
  input.addEventListener('change', async () => {
    const file = input.files && input.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      const n = await importAll(data);
      toast(t('me.imported', { n }));
      haptic('success');
      render();
    } catch (e) {
      toast(t('me.import.fail'), { type: 'error' });
      haptic('error');
    }
  });
  input.click();
}

async function doClear() {
  const ok = await confirmDialog({
    title: t('me.clearAll.title'),
    desc: t('me.clearAll.desc'),
    confirmText: t('me.clearAll'),
    danger: true
  });
  if (!ok) return;
  await clearAll();
  toast(t('me.cleared'));
  render();
}

async function doInstall() {
  const outcome = await promptInstall();
  if (outcome === 'accepted') toast(t('me.installed'));
  renderInstall();
}

/* ---------------- 挂载 ---------------- */

export function mountSettings(view) {
  root = view;

  const hero = createHero({
    title: t('me.title'),
    sub: t('me.sub'),
    actions: [
      {
        act: 'check-update',
        icon: 'refresh',
        label: t('me.checkUpdate'),
        onClick: () => doCheckUpdate(true)
      },
      themeAction()
    ]
  });
  view.innerHTML = '';
  view.appendChild(hero.el);

  const container = el(
    html`<div class="container">
      <div class="me__head">
        <div class="me__avatar">${t('app.name').slice(0, 1)}</div>
        <div>
          <div class="me__name">${t('app.name')}</div>
          <div class="me__tagline">${t('app.tagline')}</div>
        </div>
      </div>
      <div class="me__stats" data-role="stats"></div>
      <div class="version" data-role="version"></div>
      <div data-role="rows"></div>
    </div>`
  );
  view.appendChild(container);

  container.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const act = btn.dataset.act;

    switch (act) {
      case 'check-update':
        doCheckUpdate();
        break;
      case 'apply-update':
        toast(t('me.updating'), { duration: 1200 });
        applyUpdate();
        break;
      case 'theme':
        choiceSheet({
          title: t('me.theme'),
          value: getThemeMode(),
          options: [
            { value: 'system', label: t('me.theme.system') },
            { value: 'light', label: t('me.theme.light') },
            { value: 'dark', label: t('me.theme.dark') }
          ],
          onPick: (v) => {
            setThemeMode(v);
            renderRows();
            refreshThemeIcons();
          }
        });
        break;
      case 'lang':
        choiceSheet({
          title: t('me.language'),
          value: getLang(),
          options: [
            { value: 'zh', label: t('me.lang.zh') },
            { value: 'en', label: t('me.lang.en') }
          ],
          onPick: (v) => setLang(v)
        });
        break;
      case 'motion': {
        const sw = btn.querySelector('[data-switch="motion"]');
        const next = sw.getAttribute('aria-checked') !== 'true';
        sw.setAttribute('aria-checked', String(next));
        try {
          localStorage.setItem(MOTION_KEY, next ? 'reduced' : 'full');
        } catch (err) {
          /* ignore */
        }
        applyPrefs();
        break;
      }
      case 'haptics': {
        const sw = btn.querySelector('[data-switch="haptics"]');
        const next = sw.getAttribute('aria-checked') !== 'true';
        sw.setAttribute('aria-checked', String(next));
        try {
          localStorage.setItem(HAPTICS_KEY, next ? 'on' : 'off');
        } catch (err) {
          /* ignore */
        }
        applyPrefs();
        if (next) haptic('success');
        break;
      }
      case 'ai-config':
        openAISettings();
        break;
      case 'export':
        doExport();
        break;
      case 'import':
        doImport();
        break;
      case 'clear':
        doClear();
        break;
      case 'install':
        doInstall();
        break;
      case 'ios-install':
        confirmDialog({
          title: t('me.iosInstall.title'),
          desc: t('me.iosInstall.desc'),
          confirmText: t('common.done'),
          cancelText: t('common.close'),
          iconName: 'share'
        });
        break;
      default:
        break;
    }
  });

  bindHeroScroll(view);
  render();

  // 数据变化时刷新统计
  todos.subscribe(renderStats);
  notes.subscribe(renderStats);
  favorites.subscribe(renderStats);

  listen('lang:changed', () => {
    hero.setTitle(t('me.title'));
    hero.setSub(t('me.sub'));
    render();
    refreshThemeIcons();
  });
  listen('theme:changed', () => refreshThemeIcons());
  listen('pwa:installable', renderInstall);
  listen('pwa:installed', renderInstall);
  listen('pwa:update-ready', () => {
    updateState = { status: 'update', remote: updateState.remote || '?' };
    renderVersion();
  });

  return { render, checkUpdate: () => doCheckUpdate() };
}

export function unmountSettings() {
  root = null;
}
