/**
 * Surface UI — Content Transition Session
 * Router-agnostic page content fade/blur/scale transition with
 * race-condition cancellation, inert protection, and MotionCoordinator integration.
 */
(function (root) {
  'use strict';
  const su = root.SurfaceUI = root.SurfaceUI || {};
  if (su.ContentTransition) return;

  let activeSession = null;
  const isReduced = () => Boolean(root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

  function rafDelay(ms) {
    return new Promise((resolve) => {
      let done = false;
      const start = root.performance?.now?.() ?? Date.now();
      const timer = setTimeout(() => { if (!done) { done = true; resolve(); } }, ms + 50);
      function frame(now) {
        if (done) return;
        if (now - start >= ms) { done = true; clearTimeout(timer); resolve(); }
        else root.requestAnimationFrame(frame);
      }
      root.requestAnimationFrame(frame);
    });
  }

  function create({ content, loader, signal, blurPx = 18, outMs = 240, inMs = 360 } = {}) {
    if (!content) return null;
    if (activeSession) activeSession.cancel();

    let cancelled = false;
    let cleanupTimer = null;
    let motionHandle = null;
    const valid = () => !cancelled && !signal?.aborted && activeSession === session;

    const apply = (styles) => {
      if (valid() && content.isConnected) Object.assign(content.style, styles);
    };

    const session = {
      async start() {
        if (!valid()) return;
        motionHandle = su.Motion?.begin?.('navigation', { maskMode: 'defer', pauseDecor: true });
        content.inert = true;
        loader?.show?.();
        if (!isReduced()) {
          apply({
            transition: `opacity ${outMs}ms cubic-bezier(0.4, 0, 0.2, 1), filter ${outMs}ms cubic-bezier(0.4, 0, 0.2, 1), transform ${outMs}ms cubic-bezier(0.4, 0, 0.2, 1)`,
            opacity: '0',
            filter: `blur(${blurPx}px)`,
            transform: 'scale(0.97)'
          });
          await rafDelay(outMs);
        }
      },
      async complete() {
        if (!valid()) return;
        loader?.hide?.();
        if (!isReduced()) {
          apply({ transition: 'none', opacity: '0', filter: `blur(${blurPx}px)`, transform: 'scale(0.98)' });
          await new Promise((r) => root.requestAnimationFrame(() => root.requestAnimationFrame(r)));
        }
        if (!valid()) return;
        content.inert = false;
        apply({
          transition: isReduced() ? 'none' : `opacity ${inMs}ms cubic-bezier(0.22, 1, 0.36, 1), filter ${inMs}ms cubic-bezier(0.22, 1, 0.36, 1), transform ${inMs}ms cubic-bezier(0.22, 1, 0.36, 1)`,
          opacity: '1',
          filter: 'blur(0px)',
          transform: 'scale(1)'
        });
        cleanupTimer = setTimeout(() => {
          if (valid() && content.isConnected) {
            content.style.removeProperty('filter');
            content.style.removeProperty('transition');
            content.style.removeProperty('transform');
          }
          motionHandle?.end();
          motionHandle = null;
        }, isReduced() ? 0 : inMs + 20);
      },
      cancel() {
        if (cancelled) return;
        cancelled = true;
        clearTimeout(cleanupTimer);
        loader?.hide?.();
        content.inert = false;
        content.style.removeProperty('filter');
        content.style.removeProperty('transition');
        content.style.removeProperty('transform');
        content.style.opacity = '1';
        motionHandle?.end();
        motionHandle = null;
        if (activeSession === session) activeSession = null;
      }
    };

    activeSession = session;
    signal?.addEventListener?.('abort', () => session.cancel(), { once: true });
    return session;
  }

  root.ContentTransition = { create };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.ContentTransition;
})(typeof window !== 'undefined' ? window : globalThis);
