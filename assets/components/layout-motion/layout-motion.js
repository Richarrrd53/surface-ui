/**
 * Surface UI — Layout Motion (FLIP Reorder & Collapsible Height)
 * Batches DOM reads before writes to prevent layout thrashing.
 */
(function (root) {
  'use strict';
  if (root.LayoutMotion) return;

  const isReduced = () => Boolean(root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

  function capture(elements) {
    const rects = new Map();
    for (const el of elements) {
      if (el?.getBoundingClientRect) rects.set(el, el.getBoundingClientRect());
    }
    return rects;
  }

  function playFlip(beforeRects, elements, options = {}) {
    if (isReduced()) return;
    const duration = Number(options.duration) || 320;
    const easing = options.easing || 'cubic-bezier(0.22, 1, 0.36, 1)';
    const afterRects = capture(elements);

    for (const el of elements) {
      const first = beforeRects.get(el);
      const last = afterRects.get(el);
      if (!first || !last || typeof el.animate !== 'function') continue;
      const dx = first.left - last.left;
      const dy = first.top - last.top;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue;
      el.animate(
        [{ transform: `translate3d(${dx}px, ${dy}px, 0)` }, { transform: 'translate3d(0, 0, 0)' }],
        { duration, easing }
      );
    }
  }

  function animateReorder(container, mutateFn, options = {}) {
    if (!container || typeof mutateFn !== 'function') return;
    const items = Array.from(container.children);
    const before = capture(items);
    mutateFn();
    playFlip(before, Array.from(container.children), options);
  }

  root.LayoutMotion = { capture, playFlip, animateReorder };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.LayoutMotion;
})(typeof window !== 'undefined' ? window : globalThis);
