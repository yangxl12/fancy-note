// =========================================================
// 对话框：确认 / 提示
// =========================================================

import { el, html, raw, trapFocus } from '../core/dom.js';
import { icon } from './icons.js';
import { t } from '../core/i18n.js';

/**
 * confirm({ title, desc, confirmText, cancelText, danger, iconName }) → Promise<boolean>
 */
export function confirmDialog(opts = {}) {
  const {
    title = '',
    desc = '',
    confirmText = t('common.confirm'),
    cancelText = t('common.cancel'),
    danger = false,
    iconName = danger ? 'alert' : 'info'
  } = opts;

  return new Promise((resolve) => {
    const layer = document.getElementById('layer-dialog');
    const scrim = el('<div class="scrim"></div>');
    const dialog = el(
      html`<div class="dialog" role="alertdialog" aria-modal="true">
        <div class="dialog__icon" ${danger ? 'style="background:var(--danger-soft);color:var(--danger)"' : ''}>
          ${raw(icon(iconName))}
        </div>
        <h3 class="dialog__title">${title}</h3>
        ${desc ? html`<p class="dialog__desc">${desc}</p>` : ''}
        <div class="dialog__actions">
          <button type="button" class="btn btn--soft" data-role="cancel">${cancelText}</button>
          <button type="button" class="btn ${danger ? 'btn--danger' : 'btn--primary'}" data-role="ok">${confirmText}</button>
        </div>
      </div>`
    );

    let done = false;
    let release = null;
    const finish = (value) => {
      if (done) return;
      done = true;
      document.removeEventListener('keydown', onKey);
      scrim.classList.add('is-closing');
      dialog.classList.add('is-closing');
      if (release) release();
      setTimeout(() => {
        scrim.remove();
        dialog.remove();
      }, 200);
      resolve(value);
    };

    const onKey = (e) => {
      if (e.key === 'Escape') finish(false);
      if (e.key === 'Enter') finish(true);
    };
    document.addEventListener('keydown', onKey);

    dialog.querySelector('[data-role="cancel"]').addEventListener('click', () => finish(false));
    dialog.querySelector('[data-role="ok"]').addEventListener('click', () => finish(true));
    scrim.addEventListener('click', () => finish(false));

    layer.append(scrim, dialog);
    requestAnimationFrame(() => {
      release = trapFocus(dialog);
    });
  });
}
