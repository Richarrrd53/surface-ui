/**
 * Surface UI v0.2.0 — Promise-based System Dialog Service
 * Default modal backdrop: blurred + dimmed (material: 'blur', blurRadius: 12,
 * opacity: 0.4, blurMotion: 'auto', dimmingMotion: 'progressive').
 *
 * Layer separation:
 * - .su-modal-root (transparent, opacity: 1)
 * - .su-modal-scrim -> .su-modal-blur + .su-modal-dimming (independent GPU layers)
 * - .su-modal-panel (independent scale + spring/anticipation motion)
 */
(function (root) {
  'use strict';
  const su = root.SurfaceUI = root.SurfaceUI || {};
  if (su.Dialog) return;

  const getOverlay = () => su.Overlay;
  const getMotion = () => su.Motion;
  const getMorph = () => su.SurfaceMorph;

  const queue = [];
  let active = null;
  let pageSignal = null;
  let sequence = 0;

  const MOTION_PRESETS = {
    spring: {
      enterEase: 'cubic-bezier(0.34, 1.59, 0.69, 0.99)',
      exitEase: 'cubic-bezier(0.31, 0.01, 0.66, -0.59)',
      duration: 400
    },
    destructive: {
      enterEase: 'cubic-bezier(0.33, 1.53, 0.69, 0.99)',
      exitEase: 'cubic-bezier(0.31, 0.01, 0.66, -0.59)',
      duration: 420
    },
    gentle: {
      enterEase: 'cubic-bezier(0.16, 1, 0.3, 1)',
      exitEase: 'cubic-bezier(0.4, 0, 0.2, 1)',
      duration: 320
    }
  };

  const DEFAULT_BACKDROP = {
    material: 'blur',
    blurRadius: 12,
    opacity: 0.4,
    blurMotion: 'auto',      // 'auto' | 'progressive' | 'fixed' | 'none'
    dimmingMotion: 'progressive'
  };

  const isReducedMotion = () => Boolean(root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
  const isReducedTransparency = () => Boolean(root.matchMedia?.('(prefers-reduced-transparency: reduce)')?.matches);
  const supportsBackdrop = () => Boolean(
    root.CSS?.supports?.('backdrop-filter', 'blur(1px)') ||
    root.CSS?.supports?.('-webkit-backdrop-filter', 'blur(1px)') ||
    typeof document !== 'undefined'
  );

  const cancelled = (kind, reason) => (kind === 'alert' ? { dismissed: true, reason } : { confirmed: false, reason });

  function resolveBackdropPolicy(opts = {}) {
    const legacyBlur = opts.backdropBlur;
    const cfg = Object.assign({}, DEFAULT_BACKDROP, opts.backdrop || {});
    if (legacyBlur === 'none') cfg.blurMotion = 'none';
    else if (legacyBlur === 'fixed') cfg.blurMotion = 'fixed';
    else if (legacyBlur === 'progressive') cfg.blurMotion = 'progressive';

    const reduced = isReducedMotion();
    const opaquePref = isReducedTransparency() || document.documentElement?.hasAttribute?.('data-opaque-surfaces');

    if (cfg.material === 'none' || cfg.blurMotion === 'none' || opaquePref || !supportsBackdrop()) {
      return { ...cfg, effectiveBlurMode: 'none' };
    }

    if (cfg.blurMotion === 'fixed' || cfg.blurMotion === 'progressive') {
      return { ...cfg, effectiveBlurMode: reduced ? 'fixed' : cfg.blurMotion };
    }

    // 'auto': evaluate BEFORE dialog opens (never mid-animation)
    if (reduced) return { ...cfg, effectiveBlurMode: 'fixed' };
    const tier = getMotion()?.getQualityTier?.() || 'full';
    if (tier === 'lightweight') return { ...cfg, effectiveBlurMode: 'fixed' };
    if (tier === 'balanced') return { ...cfg, effectiveBlurMode: 'fixed' };
    return { ...cfg, effectiveBlurMode: 'progressive' };
  }

  function node(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text != null) el.textContent = String(text);
    return el;
  }

  function request(kind, options = {}) {
    return new Promise((resolve) => {
      const entry = { kind, options, resolve, signal: options.signal || pageSignal };
      if (entry.signal?.aborted) { resolve(cancelled(kind, 'abort')); return; }
      entry.abort = () => {
        if (active?.entry === entry) active.finish(cancelled(kind, 'abort'), true);
        else {
          const idx = queue.indexOf(entry);
          if (idx >= 0) queue.splice(idx, 1);
          entry.signal?.removeEventListener('abort', entry.abort);
          resolve(cancelled(kind, 'abort'));
        }
      };
      entry.signal?.addEventListener('abort', entry.abort, { once: true });
      queue.push(entry);
      drain();
    });
  }

  function drain() {
    if (active || !queue.length) return;
    const entry = queue.shift();
    const { kind, options: opts } = entry;

    getMorph()?.close?.('immediate');
    const reduced = isReducedMotion();
    const presetName = opts.motion?.preset || (opts.danger ? 'destructive' : 'spring');
    const preset = MOTION_PRESETS[presetName] || MOTION_PRESETS.spring;
    const duration = Number(opts.duration ?? opts.motion?.duration) || preset.duration;
    const enterEase = opts.enterEase || opts.motion?.enterEase || preset.enterEase;
    const exitEase = opts.exitEase || opts.motion?.exitEase || preset.exitEase;
    const backdrop = resolveBackdropPolicy(opts);
    const returnFocus = opts.returnFocus || document.activeElement;
    const id = `su-dialog-${++sequence}`;

    const overlay = node('div', 'su-dialog-overlay su-modal-root');
    overlay.setAttribute('data-surface-ui', '');
    const scrim = node('div', 'su-dialog-scrim su-modal-scrim');
    scrim.setAttribute('aria-hidden', 'true');
    scrim.dataset.blurMotion = backdrop.effectiveBlurMode;

    const blurLayer = node('div', 'su-modal-blur');
    const dimmingLayer = node('div', 'su-modal-dimming');
    dimmingLayer.style.background = `rgba(15, 23, 42, ${backdrop.opacity})`;
    scrim.append(blurLayer, dimmingLayer);

    const panel = node('section', 'su-dialog su-modal-panel');
    if (!reduced) panel.style.scale = '0';
    panel.dataset.kind = kind;
    if (opts.danger) panel.dataset.danger = 'true';
    panel.tabIndex = -1;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');

    const mark = node('span', 'su-dialog__mark');
    const iconPath = kind === 'prompt'
      ? '<path d="m16 3 5 5-12 12H4v-5L16 3Z"/><path d="m13 6 5 5"/>'
      : kind === 'alert'
        ? '<circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 3v1"/>'
        : '<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 4m0 3v1"/>';
    mark.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${iconPath}</svg>`;
    mark.setAttribute('aria-hidden', 'true');

    const title = node('h2', 'su-dialog__title', opts.title || (kind === 'prompt' ? 'Edit Value' : kind === 'alert' ? 'Notice' : 'Confirm Action'));
    title.id = `${id}-title`;
    panel.setAttribute('aria-labelledby', title.id);
    panel.append(mark, title);

    if (opts.description) {
      const desc = node('p', 'su-dialog__description', opts.description);
      desc.id = `${id}-description`;
      panel.setAttribute('aria-describedby', desc.id);
      panel.append(desc);
    }

    const form = node('form', 'su-dialog__form');
    form.noValidate = true;
    let input = null;
    const error = node('p', 'su-dialog__error');
    error.id = `${id}-error`;
    error.setAttribute('aria-live', 'polite');

    if (kind === 'prompt') {
      if (opts.label) {
        const label = node('label', 'su-dialog__label', opts.label);
        label.htmlFor = `${id}-input`;
        form.append(label);
      }
      input = node('input', 'su-dialog__input');
      input.id = `${id}-input`;
      input.type = opts.inputType || 'text';
      input.value = opts.value == null ? '' : String(opts.value);
      if (opts.placeholder) input.placeholder = String(opts.placeholder);
      input.setAttribute('aria-describedby', error.id);
      const field = node('div', 'su-dialog__field');
      field.append(input);
      form.append(field);
    }

    if (kind === 'custom' && opts.content) form.append(opts.content);
    form.append(error);

    const actions = node('div', 'su-dialog__actions');
    const cancel = node('button', 'su-dialog__button su-dialog__cancel', opts.cancelText || 'Cancel');
    cancel.type = 'button';
    const submit = node('button', 'su-dialog__button su-dialog__submit', opts.confirmText || 'Confirm');
    submit.type = 'submit';
    if (opts.danger) submit.dataset.danger = 'true';

    if (kind !== 'alert') actions.append(cancel);
    actions.append(submit);
    form.append(actions);
    panel.append(form);
    overlay.append(scrim, panel);
    document.body.append(overlay);

    let busy = false, settled = false, timer = null;
    const animations = [];
    const motionHandle = getMotion()?.begin?.('dialog', { maskMode: 'defer', pauseDecor: true });

    const lease = getOverlay()?.acquire?.({
      overlay,
      panel,
      returnFocus,
      initialFocus: input || (opts.danger && kind !== 'alert' ? cancel : submit),
      onEscape: () => { if (kind !== 'alert' && !busy) finish(cancelled(kind, 'escape')); }
    });

    if (input) input.select();

    function animate(el, frames, ms, easing) {
      if (typeof el.animate === 'function') animations.push(el.animate(frames, { duration: ms, easing, fill: 'both' }));
    }

    function dispose(result) {
      clearTimeout(timer);
      animations.forEach((a) => { try { a.cancel(); } catch (_) {} });
      motionHandle?.end();
      entry.signal?.removeEventListener('abort', entry.abort);
      if (input && opts.inputType === 'password') input.value = '';
      overlay.remove();
      lease?.release({ restoreFocus: result.reason !== 'abort' });
      active = null;
      entry.resolve(result);
      drain();
    }

    function finish(result, immediate = false) {
      if (settled) {
        if (immediate && active?.entry === entry) dispose(result);
        return;
      }
      settled = true;
      submit.disabled = true;
      cancel.disabled = true;
      if (immediate || reduced) { dispose(result); return; }

      const renderedScale = root.getComputedStyle?.(panel)?.scale;
      const currentScale = !renderedScale || renderedScale === 'none' ? '1' : renderedScale;
      const currentDim = parseFloat(root.getComputedStyle?.(dimmingLayer)?.opacity) || 1;
      const currentBlurOp = parseFloat(root.getComputedStyle?.(blurLayer)?.opacity) || 1;
      animations.forEach((a) => { try { a.cancel(); } catch (_) {} });

      animate(dimmingLayer, [{ opacity: currentDim }, { opacity: 0 }], duration, 'cubic-bezier(0.8, 0, 0.6, 1)');
      if (backdrop.effectiveBlurMode === 'progressive') {
        animate(blurLayer, [
          { backdropFilter: `blur(${backdrop.blurRadius}px)`, opacity: currentBlurOp },
          { backdropFilter: 'blur(0px)', opacity: 0 }
        ], duration, 'cubic-bezier(0.8, 0, 0.6, 1)');
      } else if (backdrop.effectiveBlurMode === 'fixed') {
        animate(blurLayer, [{ opacity: currentBlurOp }, { opacity: 0 }], duration, 'cubic-bezier(0.8, 0, 0.6, 1)');
      }
      animate(panel, [{ scale: currentScale }, { scale: '0' }], duration, exitEase);
      timer = setTimeout(() => dispose(result), duration);
    }

    active = { entry, finish };

    cancel.addEventListener('click', () => { if (!busy) finish(cancelled(kind, 'cancel')); });
    overlay.addEventListener('click', (event) => {
      if (event.target === overlay && !busy && !settled) finish(cancelled(kind, 'backdrop'));
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (busy || settled) return;
      const value = input ? input.value : undefined;
      busy = true; submit.disabled = true; cancel.disabled = true;
      try {
        const errMsg = await opts.validate?.(value);
        if (settled) return;
        if (errMsg) throw new Error(errMsg);
        await opts.onSubmit?.(value);
        if (settled) return;
        finish(kind === 'alert' ? { dismissed: true, reason: 'acknowledge' } : kind === 'prompt' ? { confirmed: true, value } : { confirmed: true });
      } catch (err) {
        if (settled) return;
        error.textContent = err?.message || 'Action failed';
        input?.setAttribute('aria-invalid', 'true');
      } finally {
        if (!settled) {
          busy = false; submit.disabled = false; cancel.disabled = false;
          input?.focus();
        }
      }
    });

    input?.addEventListener('input', () => { error.textContent = ''; input.removeAttribute('aria-invalid'); });

    const blurCss = `blur(${backdrop.blurRadius}px)`;
    if (reduced) {
      dimmingLayer.style.opacity = '1';
      if (backdrop.effectiveBlurMode !== 'none') {
        blurLayer.style.backdropFilter = blurCss;
        blurLayer.style.webkitBackdropFilter = blurCss;
        blurLayer.style.opacity = '1';
      }
    } else {
      animate(dimmingLayer, [{ opacity: 0 }, { opacity: 1 }], duration, 'cubic-bezier(0.4, 0, 0.2, 1)');
      if (backdrop.effectiveBlurMode === 'progressive') {
        blurLayer.style.webkitBackdropFilter = blurCss;
        animate(blurLayer, [
          { backdropFilter: 'blur(0px)', opacity: 0.2 },
          { backdropFilter: blurCss, opacity: 1 }
        ], duration, 'cubic-bezier(0.4, 0, 0.2, 1)');
      } else if (backdrop.effectiveBlurMode === 'fixed') {
        blurLayer.style.backdropFilter = blurCss;
        blurLayer.style.webkitBackdropFilter = blurCss;
        animate(blurLayer, [{ opacity: 0 }, { opacity: 1 }], duration, 'cubic-bezier(0.4, 0, 0.2, 1)');
      }
      animate(panel, [{ scale: '0' }, { scale: '1' }], duration, enterEase);
    }
  }

  const api = {
    alert: (options) => request('alert', typeof options === 'string' ? { description: options } : options),
    confirm: (options) => request('confirm', typeof options === 'string' ? { description: options } : options),
    prompt: (options) => request('prompt', options),
    custom: (options) => request('custom', options),
    setPageSignal: (signal) => { pageSignal = signal; },
    isActive: () => Boolean(active),
    DEFAULT_BACKDROP,
    MOTION_PRESETS
  };

  su.Dialog = api;
  if (!root.DialogService) root.DialogService = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
