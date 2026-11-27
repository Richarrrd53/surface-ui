/**
 * Surface UI — Toast & Undo System
 * Supports variants (info, success, warning, error, loading),
 * Undo action callback, duplicate message coalescing, and auto-dismiss.
 */
(function (root) {
  'use strict';
  if (root.ToastSystem) return;

  let stackEl = null;
  const activeToasts = new Map();

  function ensureStack() {
    if (stackEl && stackEl.isConnected) return stackEl;
    stackEl = document.createElement('div');
    stackEl.className = 'su-toast-stack';
    stackEl.setAttribute('aria-live', 'polite');
    stackEl.setAttribute('aria-atomic', 'false');
    document.body.appendChild(stackEl);
    return stackEl;
  }

  function dismiss(id) {
    const entry = activeToasts.get(id);
    if (!entry) return;
    activeToasts.delete(id);
    clearTimeout(entry.timer);
    entry.el.classList.remove('is-visible');
    setTimeout(() => entry.el.remove(), 260);
  }

  function show(message, options = {}) {
    const stack = ensureStack();
    const variant = options.variant || 'info';
    const duration = options.duration !== undefined ? Number(options.duration) : (variant === 'loading' ? 0 : 4000);
    const key = `${variant}:${message}`;

    // Coalesce duplicate visible messages
    if (activeToasts.has(key)) {
      const existing = activeToasts.get(key);
      clearTimeout(existing.timer);
      if (duration > 0) existing.timer = setTimeout(() => dismiss(key), duration);
      return { dismiss: () => dismiss(key), el: existing.el };
    }

    const el = document.createElement('div');
    el.className = 'su-toast';
    el.dataset.variant = variant;
    el.setAttribute('role', variant === 'error' ? 'alert' : 'status');

    const text = document.createElement('span');
    text.textContent = String(message);
    el.appendChild(text);

    if (typeof options.onUndo === 'function') {
      const undoBtn = document.createElement('button');
      undoBtn.type = 'button';
      undoBtn.className = 'su-toast__undo';
      undoBtn.textContent = options.undoLabel || 'Undo';
      undoBtn.addEventListener('click', () => {
        options.onUndo();
        dismiss(key);
      });
      el.appendChild(undoBtn);
    }

    stack.appendChild(el);
    requestAnimationFrame(() => el.classList.add('is-visible'));

    const timer = duration > 0 ? setTimeout(() => dismiss(key), duration) : null;
    activeToasts.set(key, { el, timer });
    return { dismiss: () => dismiss(key), el };
  }

  function dismissAll() {
    for (const key of Array.from(activeToasts.keys())) dismiss(key);
  }

  const su = root.SurfaceUI = root.SurfaceUI || {};
  const api = {
    show,
    success: (msg, opts) => show(msg, { ...opts, variant: 'success' }),
    error: (msg, opts) => show(msg, { ...opts, variant: 'error' }),
    warning: (msg, opts) => show(msg, { ...opts, variant: 'warning' }),
    info: (msg, opts) => show(msg, { ...opts, variant: 'info' }),
    loading: (msg, opts) => show(msg, { ...opts, variant: 'loading', duration: 0 }),
    dismissAll
  };
  su.Toast = api;
  if (!root.ToastSystem) root.ToastSystem = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
