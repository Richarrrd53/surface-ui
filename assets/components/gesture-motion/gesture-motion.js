/**
 * Surface UI — Gesture Motion & Spring Physics Engine
 * Reusable pointer tracking, velocity sampling, elastic resistance,
 * spring settle/return, and snap-point resolution.
 */
(function (root) {
  'use strict';
  const su = root.SurfaceUI = root.SurfaceUI || {};
  if (su.Gesture) return;

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

  /**
   * Rubber-band resistance curve: approaches `max` asymptotically as `raw` grows.
   */
  function rubberBand(raw, max = 12, sensitivity = 0.16) {
    if (!max) return 0;
    return Math.sign(raw) * max * (1 - 1 / (1 + (Math.abs(raw) * sensitivity) / max));
  }

  /**
   * Find closest snap point by position + projected inertia.
   */
  function resolveSnap(value, velocity, points, inertiaFactor = 0.12) {
    if (!points || !points.length) return value;
    const projected = value + velocity * inertiaFactor;
    let best = points[0];
    let minDist = Infinity;
    for (let i = 0; i < points.length; i++) {
      const d = Math.abs(projected - points[i]);
      if (d < minDist) {
        minDist = d;
        best = points[i];
      }
    }
    return best;
  }

  /**
   * Run a 1D/multi-dimensional spring animation using sub-stepped semi-implicit Euler.
   */
  function spring(initial, target, options = {}) {
    const stiffness = Number(options.stiffness) || 220;
    const damping = Number(options.damping) || 24;
    const mass = Math.max(0.1, Number(options.mass) || 1);
    const threshold = Number(options.threshold) || 0.001;
    const keys = Object.keys(initial);
    const state = { ...initial };
    const vel = {};
    for (const k of keys) vel[k] = Number(options.velocity?.[k]) || 0;

    let rafId = null;
    let stopped = false;
    let last = root.performance?.now?.() ?? Date.now();
    const isReduced = Boolean(root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

    const tick = (now) => {
      rafId = null;
      if (stopped) return;
      const dt = clamp(((typeof now === 'number' ? now : (root.performance?.now?.() ?? Date.now())) - last) / 1000, 0, 0.05);
      last = typeof now === 'number' ? now : last;

      let settled = true;
      if (isReduced) {
        for (const k of keys) { state[k] = target[k]; vel[k] = 0; }
      } else {
        const subDt = dt / 4;
        for (let step = 0; step < 4; step++) {
          for (const k of keys) {
            const force = -stiffness * (state[k] - target[k]) - damping * vel[k];
            vel[k] += (force / mass) * subDt;
            state[k] += vel[k] * subDt;
          }
        }
        for (const k of keys) {
          if (Math.abs(state[k] - target[k]) >= threshold || Math.abs(vel[k]) >= threshold * 4) {
            settled = false;
          } else {
            state[k] = target[k];
            vel[k] = 0;
          }
        }
      }

      options.onUpdate?.(state);
      if (settled) {
        stopped = true;
        options.onComplete?.(state);
      } else {
        rafId = root.requestAnimationFrame(tick);
      }
    };

    if (isReduced) tick(last);
    else rafId = root.requestAnimationFrame(tick);

    return {
      cancel() {
        if (stopped) return;
        stopped = true;
        if (rafId !== null) root.cancelAnimationFrame(rafId);
      }
    };
  }

  /**
   * Attach pointer tracking with velocity sampling & capture.
   */
  function track(element, handlers = {}) {
    if (!element) return { destroy() {} };
    let pointerId = null;
    let startX = 0, startY = 0, lastX = 0, lastY = 0, lastTime = 0;
    let vx = 0, vy = 0;

    const onDown = (e) => {
      if (e.button > 0 || e.isPrimary === false || pointerId !== null) return;
      pointerId = e.pointerId;
      startX = lastX = e.clientX;
      startY = lastY = e.clientY;
      lastTime = root.performance?.now?.() ?? Date.now();
      vx = 0; vy = 0;
      try { element.setPointerCapture?.(pointerId); } catch (_) {}
      handlers.onStart?.({ x: startX, y: startY, event: e });
      root.addEventListener('pointermove', onMove, { passive: false });
      root.addEventListener('pointerup', onUp);
      root.addEventListener('pointercancel', onCancel);
    };

    const onMove = (e) => {
      if (e.pointerId !== pointerId) return;
      const now = root.performance?.now?.() ?? Date.now();
      const dt = Math.max(4, now - lastTime);
      vx = ((e.clientX - lastX) / dt) * 1000;
      vy = ((e.clientY - lastY) / dt) * 1000;
      lastX = e.clientX;
      lastY = e.clientY;
      lastTime = now;
      handlers.onMove?.({
        x: e.clientX, y: e.clientY,
        dx: e.clientX - startX, dy: e.clientY - startY,
        vx, vy, event: e
      });
    };

    const finish = (cancelled, e) => {
      if (pointerId === null) return;
      try { if (element.hasPointerCapture?.(pointerId)) element.releasePointerCapture(pointerId); } catch (_) {}
      pointerId = null;
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerup', onUp);
      root.removeEventListener('pointercancel', onCancel);
      handlers.onEnd?.({
        x: lastX, y: lastY,
        dx: lastX - startX, dy: lastY - startY,
        vx, vy, cancelled, event: e
      });
    };

    const onUp = (e) => { if (e.pointerId === pointerId) finish(false, e); };
    const onCancel = (e) => { if (e.pointerId === pointerId) finish(true, e); };

    element.addEventListener('pointerdown', onDown);
    return {
      destroy() {
        finish(true, null);
        element.removeEventListener('pointerdown', onDown);
      }
    };
  }

  const api = { rubberBand, resolveSnap, spring, track };
  su.Gesture = api;
  if (!root.GestureMotion) root.GestureMotion = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
