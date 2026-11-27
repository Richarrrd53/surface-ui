/**
 * Surface UI — Tactile Floating Bottom Navigation
 * Supports arbitrary item counts and widths, pointer-tracking indicator,
 * clip-path focus track, velocity/direction stretch, and spring snap.
 */
(function (root) {
  'use strict';
  const su = root.SurfaceUI = root.SurfaceUI || {};
  if (su.TactileNavigation) return;

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

  function mount(navEl, options = {}) {
    if (!navEl) return { destroy() {} };
    const indicator = navEl.querySelector('.su-bottom-nav__indicator');
    const baseTrack = navEl.querySelector('.su-bottom-nav__track--base');
    const focusTrack = navEl.querySelector('.su-bottom-nav__track--focus');
    const itemSelector = options.itemSelector || '.su-bottom-nav__item:not(.su-bottom-nav__center-action)';

    let metrics = [];
    let navRect = null;
    let activeItem = navEl.querySelector(`${itemSelector}[aria-current="page"], ${itemSelector}.is-active`) || navEl.querySelector(itemSelector);
    let curX = 0;
    let curW = 72;
    let activeSpring = null;
    const insetX = 5;

    function measure() {
      navRect = navEl.getBoundingClientRect();
      const items = Array.from(baseTrack ? baseTrack.querySelectorAll(itemSelector) : navEl.querySelectorAll(itemSelector));
      metrics = items.map((item) => {
        const r = item.getBoundingClientRect();
        return {
          item,
          left: r.left - navRect.left,
          width: Math.max(44, r.width),
          centerX: r.left + r.width / 2
        };
      });
    }

    function paint(x, width, scale = 1) {
      if (!indicator || !navRect) return;
      curX = x;
      curW = width;
      indicator.classList.add('is-active');
      indicator.style.width = `${width}px`;
      indicator.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0) scale(${scale.toFixed(4)})`;

      if (focusTrack && navRect.width > 0) {
        const leftInset = clamp(x, 0, navRect.width);
        const rightInset = clamp(navRect.width - (x + width), 0, navRect.width);
        navEl.style.setProperty('--su-nav-clip-path', `inset(0 ${rightInset.toFixed(1)}px 0 ${leftInset.toFixed(1)}px round 999px)`);
      }
    }

    function snapTo(item, animate = true) {
      measure();
      const m = metrics.find((entry) => entry.item === item) || metrics[0];
      if (!m || !navRect) return;
      activeItem = m.item;
      metrics.forEach((entry) => {
        entry.item.classList.toggle('is-active', entry.item === activeItem);
        if (entry.item === activeItem) entry.item.setAttribute('aria-current', 'page');
        else entry.item.removeAttribute('aria-current');
      });
      const targetX = clamp(m.left, insetX, Math.max(insetX, navRect.width - m.width - insetX));
      activeSpring?.cancel();
      if (!animate || !su.Gesture) {
        paint(targetX, m.width, 1);
        return;
      }
      activeSpring = su.Gesture.spring(
        { x: curX, width: curW, scale: 0.96 },
        { x: targetX, width: m.width, scale: 1 },
        {
          stiffness: 260,
          damping: 26,
          onUpdate: (s) => paint(s.x, s.width, s.scale)
        }
      );
    }

    function findClosest(clientX) {
      let best = metrics[0] || null;
      let minDist = Infinity;
      for (const m of metrics) {
        const d = Math.abs(clientX - m.centerX);
        if (d < minDist) { minDist = d; best = m; }
      }
      return best;
    }

    const tracker = su.Gesture?.track(navEl, {
      onStart({ x, event }) {
        if (event.target?.closest?.('.su-bottom-nav__center-action')) return;
        activeSpring?.cancel();
        measure();
        const m = findClosest(x);
        if (m) {
          const targetX = clamp(m.left, insetX, Math.max(insetX, navRect.width - m.width - insetX));
          paint(targetX, m.width, 0.945);
        }
      },
      onMove({ x, dx, dy, event }) {
        if (event.target?.closest?.('.su-bottom-nav__center-action')) return;
        if (event.cancelable) event.preventDefault();
        const rx = su.Gesture.rubberBand(dx, 8, 0.16);
        const ry = su.Gesture.rubberBand(dy, 4, 0.16);
        navEl.style.transform = `translate3d(${rx.toFixed(2)}px, ${ry.toFixed(2)}px, 0) scale(1.02)`;
        const m = findClosest(x);
        if (m && navRect) {
          const fingerX = clamp(x - navRect.left - m.width / 2, insetX, Math.max(insetX, navRect.width - m.width - insetX));
          paint(fingerX, m.width, 0.945);
        }
      },
      onEnd({ x, cancelled }) {
        navEl.style.transform = '';
        if (cancelled) { snapTo(activeItem, true); return; }
        const m = findClosest(x);
        if (m) {
          snapTo(m.item, true);
          options.onSelect?.(m.item, m.item.dataset.navId || m.item.getAttribute('href'));
        } else {
          snapTo(activeItem, true);
        }
      }
    });

    const onResize = () => snapTo(activeItem, false);
    root.addEventListener('resize', onResize, { passive: true });
    snapTo(activeItem, false);

    return {
      setActive: (itemOrId, animate = true) => {
        const target = typeof itemOrId === 'string'
          ? metrics.find((m) => m.item.dataset.navId === itemOrId)?.item
          : itemOrId;
        if (target) snapTo(target, animate);
      },
      destroy() {
        activeSpring?.cancel();
        tracker?.destroy();
        root.removeEventListener('resize', onResize);
      }
    };
  }

  const api = { mount };
  su.TactileNavigation = api;
  if (!root.TactileNavigation) root.TactileNavigation = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
