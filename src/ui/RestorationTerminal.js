import { el } from './dom.js';
import { Panel } from './Menus.js';
import { t } from '../i18n/index.js';
void t;

/**
 * Close-up interface of the physical restoration terminal (Room 01).
 * Styled as the 2006 access-control box seen in 3D — monochrome LCD,
 * steel bezel, two physical buttons. Used identically by 3D and 2D modes.
 *
 * It never decides correctness itself: it calls `submit(answer)` which goes
 * through ChallengeService (mock in dev, backend in production).
 */
export class RestorationTerminalPanel extends Panel {
  constructor(root, { submit, isUnlocked, audio, onStatus, variant = '', labels = {} }) {
    const L = (k) => labels[k] ?? t('rt.' + k);
    super(root, { cls: 'rt-panel' + (variant ? ' rt-' + variant : ''), title: L('title') });
    this.L = L;
    this.submitFn = submit; this.isUnlocked = isUnlocked; this.audio = audio; this.onStatus = onStatus;
    this.titleEl.classList.add('sr-only');
    this.status = el('span', { class: 'rt-status' });
    this.input = el('input', {
      class: 'rt-input', type: 'text', maxlength: '64', autocomplete: 'off', autocapitalize: variant ? 'none' : 'characters', spellcheck: 'false',
      'aria-label': L('code'), id: 'rt-code' + (variant ? '-' + variant : ''),
    });
    this.msg = el('div', { class: 'rt-msg', role: 'status', 'aria-live': 'assertive' });
    this.okBtn = el('button', { class: 'rt-key rt-ok', type: 'button', onclick: () => this.submit() }, L('validate'));
    this.quitBtn = el('button', { class: 'rt-key', type: 'button', onclick: () => this.close() }, L('quit'));
    this.form = el('div', { class: 'rt-form' }, el('label', { class: 'rt-label', for: 'rt-code' + (variant ? '-' + variant : '') }, L('code')), this.input);
    const screen = el('div', { class: 'rt-screen' },
      el('div', { class: 'rt-line rt-head' }, L('title').toUpperCase()),
      el('div', { class: 'rt-line' }, L('archive')),
      el('div', { class: 'rt-line' }, L('statusLabel'), ' ', this.status),
      this.form, this.msg);
    this.body.replaceChildren(el('div', { class: 'rt-device' },
      el('span', { class: 'rt-led' }),
      screen,
      el('div', { class: 'rt-keys' }, this.okBtn, this.quitBtn),
      el('div', { class: 'rt-plate' }, L('plate'))));
    this.input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); this.submit(); return; }
      if (e.key.length === 1) this.audio?.play('termKey');
    });
    this.busy = false;
  }

  open() {
    this.render();
    super.open();
    setTimeout(() => (this.isUnlocked() ? this.quitBtn : this.input).focus(), 40);
  }

  render(message, kind) {
    const unlocked = this.isUnlocked();
    this.el.classList.toggle('unlocked', unlocked);
    this.status.textContent = unlocked ? this.L('unlocked') : this.L('locked');
    this.form.hidden = unlocked;
    this.okBtn.disabled = unlocked;
    this.msg.className = 'rt-msg' + (kind ? ' ' + kind : '');
    this.msg.textContent = message ?? (unlocked ? this.L('cabinetOpen') : '');
  }

  async submit() {
    if (this.busy || this.isUnlocked()) return;
    const v = this.input.value;
    if (!v.trim()) { this.input.focus(); return; }
    this.busy = true; this.okBtn.disabled = true;
    this.audio?.play('termKey');
    this.render(this.L('checking'), 'busy');
    let res;
    try { res = await this.submitFn(v); } catch { res = { ok: false }; }
    this.busy = false; this.okBtn.disabled = false;
    if (!res.ok) { this.render(res.message || this.L('error'), 'err'); this.audio?.play('error'); return; }
    if (!res.correct) {
      this.render(this.L('wrong'), 'err');
      this.audio?.play('error');
      this.onStatus?.('error');
      this.input.select();
      setTimeout(() => { if (!this.isUnlocked()) this.onStatus?.('locked'); }, 2200);
      return;
    }
    this.input.value = '';
    this.render(this.L('accepted'), 'ok');
    setTimeout(() => { if (this.isOpen) { this.render(this.L('accepted') + ' — ' + this.L('cabinetOpen'), 'ok'); this.quitBtn.focus(); } }, 1100);
  }
}
