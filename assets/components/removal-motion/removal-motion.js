/**
 * Surface UI — Removal & Restore Motion
 * Visual-only Bezier arc removal/move-to-destination motion decoupled from business state.
 */
(function (root) {
  'use strict';
  if (root.RemovalMotion) return;

  const clamp = (n) => Math.max(0, Math.min(1, n));

  function sample(geometry, progress) {
    const t = clamp(progress);
    const f = clamp(t / 0.75);
    const q = 1 - f;
    return {
      x: 2 * q * f * geometry.dx * 0.45 + f * f * geometry.dx,
      y: 2 * q * f * (-geometry.lift) + f * f * geometry.dy,
      scale: 1 / (1 + (1 / geometry.endScale - 1) * f),
      rotate: 360 * f,
      opacity: f >= 1 ? 0 : 1 - clamp((f - 0.75) / 0.25)
    };
  }

  function animate({ element, destination, signal, duration = 900 }) {
    if (!element || !destination) return { finished: Promise.resolve({ cancelled: true }), cancel() {} };
    const a = element.getBoundingClientRect();
    const b = destination.getBoundingClientRect();
    const geometry = {
      dx: (b.left + b.width / 2) - (a.left + a.width / 2),
      dy: Math.max(24, (b.top + b.height / 2) - (a.top + a.height / 2)),
      lift: Math.max(64, a.height * 0.65),
      endScale: Math.max(0.05, Math.min(0.18, b.width / Math.max(1, a.width) * 0.2))
    };

    const reduced = Boolean(root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
    let frame = null, started = null, done = false, resolve;
    const finished = new Promise((r) => { resolve = r; });

    element.style.transformOrigin = '50% 50%';
    element.style.willChange = 'transform, opacity';

    function finish(cancelled = false) {
      if (done) return;
      done = true;
      if (frame !== null) root.cancelAnimationFrame(frame);
      element.style.willChange = 'auto';
      signal?.removeEventListener('abort', onCancel);
      resolve({ cancelled, geometry });
    }

    function paint(t) {
      const p = sample(geometry, t);
      element.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) rotateX(${p.rotate}deg) scale(${p.scale})`;
      element.style.opacity = String(p.opacity);
    }

    function tick(time) {
      if (done) return;
      if (element.isConnected === false) { finish(true); return; }
      if (started === null) started = time;
      const t = clamp((time - started) / duration);
      paint(t);
      if (t === 1) finish(false);
      else frame = root.requestAnimationFrame(tick);
    }

    function onCancel() { finish(true); }
    signal?.addEventListener('abort', onCancel, { once: true });

    if (signal?.aborted) finish(true);
    else if (reduced) { paint(1); finish(false); }
    else frame = root.requestAnimationFrame(tick);

    return { finished, cancel: onCancel, geometry };
  }

  root.RemovalMotion = { sample, animate };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.RemovalMotion;
})(typeof window !== 'undefined' ? window : globalThis);
