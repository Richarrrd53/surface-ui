/**
 * Surface UI — Shared Element Transition (FLIP Clone Engine)
 * Generalized from StoryboardAI ProjectCoverTransition.
 * Supports card-to-detail, image-to-preview, gallery-to-lightbox,
 * reverse return, abort cancellation, and unloaded image handling.
 */
(function (root) {
  'use strict';
  const su = root.SurfaceUI = root.SurfaceUI || {};
  if (su.SharedElement) return;

  let activeSession = null;
  const isReduced = () => Boolean(root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

  function computeTargetBox(aspectRatio, vw, vh, padding = 48) {
    const maxW = Math.min(820, Math.max(240, vw - padding * 2));
    const maxH = Math.max(180, vh - padding * 2 - 80);
    let width = maxW;
    let height = width / Math.max(0.25, aspectRatio);
    if (height > maxH) {
      height = maxH;
      width = height * aspectRatio;
    }
    return {
      width,
      height,
      left: (vw - width) / 2,
      top: Math.max(padding, (vh - height) / 2 - 20)
    };
  }

  function launch(sourceEl, options = {}) {
    if (!sourceEl) return null;
    if (activeSession) activeSession.cancel();

    const rect = sourceEl.getBoundingClientRect();
    const vw = root.innerWidth || document.documentElement.clientWidth || 1200;
    const vh = root.innerHeight || document.documentElement.clientHeight || 800;
    const aspectRatio = Number(options.aspectRatio) || (rect.width / Math.max(1, rect.height)) || (16 / 9);
    const targetBox = options.targetRect || computeTargetBox(aspectRatio, vw, vh);
    const duration = Number(options.duration) || 480;
    const radiusFrom = options.radiusFrom || root.getComputedStyle?.(sourceEl)?.borderRadius || '16px';
    const radiusTo = options.radiusTo || '24px';

    const motionHandle = su.Motion?.begin?.('cover', { maskMode: 'defer', pauseDecor: true });

    const layer = document.createElement('div');
    layer.className = 'su-shared-transition-layer';
    layer.style.cssText = 'position:fixed;inset:0;z-index:var(--su-layer-transition,650);pointer-events:auto;';

    const scrim = document.createElement('div');
    scrim.style.cssText = 'position:fixed;inset:0;background:var(--su-surface-overlay,rgba(15,23,42,0.55));opacity:0;';

    const clone = sourceEl.cloneNode(true);
    clone.style.cssText = `
      position:fixed;margin:0;left:${targetBox.left}px;top:${targetBox.top}px;
      width:${targetBox.width}px;height:${targetBox.height}px;
      transform-origin:0 0;overflow:hidden;border-radius:${radiusTo};
      box-shadow:0 28px 64px rgba(15,23,42,0.38);contain:layout style paint;
    `;

    layer.append(scrim, clone);
    document.body.appendChild(layer);
    sourceEl.style.visibility = 'hidden';

    const dx = rect.left - targetBox.left;
    const dy = rect.top - targetBox.top;
    const sx = rect.width / Math.max(1, targetBox.width);
    const sy = rect.height / Math.max(1, targetBox.height);

    let settled = false;
    let currentAnim = null;
    let scrimAnim = null;

    const cleanup = () => {
      if (settled) return;
      settled = true;
      currentAnim?.cancel();
      scrimAnim?.cancel();
      sourceEl.style.visibility = '';
      layer.remove();
      motionHandle?.end();
      if (activeSession === session) activeSession = null;
    };

    const enterPromise = new Promise((resolve) => {
      if (isReduced() || typeof clone.animate !== 'function') {
        scrim.style.opacity = '1';
        resolve({ cancelled: false });
        return;
      }
      scrimAnim = scrim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: Math.round(duration * 0.7), easing: 'ease', fill: 'forwards' });
      currentAnim = clone.animate(
        [
          { transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`, borderRadius: radiusFrom },
          { transform: 'translate3d(0, 0, 0) scale(1, 1)', borderRadius: radiusTo }
        ],
        { duration, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' }
      );
      currentAnim.onfinish = () => resolve({ cancelled: false });
    });

    const session = {
      layer,
      clone,
      scrim,
      ready: enterPromise,
      async reverse() {
        if (settled) return;
        const backRect = sourceEl.isConnected ? sourceEl.getBoundingClientRect() : rect;
        const rDx = backRect.left - targetBox.left;
        const rDy = backRect.top - targetBox.top;
        const rSx = backRect.width / Math.max(1, targetBox.width);
        const rSy = backRect.height / Math.max(1, targetBox.height);

        if (!isReduced() && typeof clone.animate === 'function') {
          scrimAnim = scrim.animate([{ opacity: 1 }, { opacity: 0 }], { duration: Math.round(duration * 0.75), easing: 'ease', fill: 'forwards' });
          currentAnim = clone.animate(
            [
              { transform: 'translate3d(0, 0, 0) scale(1, 1)', borderRadius: radiusTo },
              { transform: `translate3d(${rDx}px, ${rDy}px, 0) scale(${rSx}, ${rSy})`, borderRadius: radiusFrom }
            ],
            { duration: Math.round(duration * 0.8), easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
          );
          await new Promise((r) => { currentAnim.onfinish = r; currentAnim.oncancel = r; });
        }
        cleanup();
      },
      cancel() { cleanup(); }
    };

    activeSession = session;
    options.signal?.addEventListener?.('abort', () => session.cancel(), { once: true });
    return session;
  }

  const api = { launch, computeTargetBox };
  su.SharedElement = api;
  if (!root.SharedElementTransition) root.SharedElementTransition = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
