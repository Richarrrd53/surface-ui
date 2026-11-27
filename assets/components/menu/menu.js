/**
 * Surface UI — Lightweight Menu Controller
 * Supports viewport collision detection, keyboard navigation,
 * OverlayManager popover ownership, and optional SurfaceMorph delegation.
 */
(function (root) {
  'use strict';
  const su = root.SurfaceUI = root.SurfaceUI || {};
  if (su.Menu) return;

  let activeMenu = null;

  function focusableItems(menu) {
    return Array.from(menu.querySelectorAll('.su-menu-item, [role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]'))
      .filter((el) => !el.disabled && el.getAttribute('aria-disabled') !== 'true' && !el.hidden);
  }

  function positionMenu(menu, triggerRect, align = 'start', gap = 8) {
    const vw = root.innerWidth || document.documentElement.clientWidth || 1024;
    const vh = root.innerHeight || document.documentElement.clientHeight || 768;
    const rect = menu.getBoundingClientRect();
    const w = rect.width || 220;
    const h = rect.height || 180;
    const margin = 12;

    let left = align === 'end'
      ? triggerRect.right - w
      : align === 'center'
        ? triggerRect.left + (triggerRect.width - w) / 2
        : triggerRect.left;
    left = Math.max(margin, Math.min(vw - w - margin, left));

    let top = triggerRect.bottom + gap;
    let originY = 'top';
    if (top + h > vh - margin && triggerRect.top - h - gap >= margin) {
      top = triggerRect.top - h - gap;
      originY = 'bottom';
    } else {
      top = Math.max(margin, Math.min(vh - h - margin, top));
    }

    menu.style.left = `${Math.round(left)}px`;
    menu.style.top = `${Math.round(top)}px`;
    menu.style.transformOrigin = `${originY} center`;
  }

  function close(reason = 'close') {
    if (!activeMenu) return;
    const m = activeMenu;
    activeMenu = null;
    m.lease?.release();
    m.menu.classList.remove('is-open');
    m.trigger?.setAttribute?.('aria-expanded', 'false');
    setTimeout(() => { m.menu.remove(); }, 180);
    if (reason !== 'outside_click' && reason !== 'navigation' && m.trigger?.isConnected) {
      m.trigger.focus?.({ preventScroll: true });
    }
    m.onClose?.(reason);
  }

  function open(trigger, options = {}) {
    if (options.mode === 'morph' && su.SurfaceMorph) {
      return su.SurfaceMorph.open(trigger, options);
    }
    if (!trigger || !options.content) return null;
    if (activeMenu?.trigger === trigger) {
      close('toggle');
      return null;
    }
    close('replaced');

    const menu = document.createElement('div');
    menu.className = 'su-menu' + (options.className ? ' ' + options.className : '');
    menu.setAttribute('role', options.role || 'menu');
    menu.setAttribute('aria-label', options.label || 'Menu');
    menu.appendChild(options.content);
    document.body.appendChild(menu);

    const triggerRect = options.rect || trigger.getBoundingClientRect();
    positionMenu(menu, triggerRect, options.align || 'start');

    const items = focusableItems(menu);
    items.forEach((el, idx) => { el.tabIndex = idx === 0 ? 0 : -1; });

    const onKey = (e) => {
      const list = focusableItems(menu);
      const idx = list.indexOf(document.activeElement);
      if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key) && list.length) {
        e.preventDefault();
        const next = e.key === 'Home' ? 0 : e.key === 'End' ? list.length - 1 : (idx + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length;
        list.forEach((el, i) => { el.tabIndex = i === next ? 0 : -1; });
        list[next].focus();
      }
    };
    menu.addEventListener('keydown', onKey);

    const lease = su.Overlay?.acquirePopover?.({
      panel: menu,
      trigger,
      signal: options.signal,
      onDismiss: (reason) => close(reason)
    });

    trigger.setAttribute?.('aria-expanded', 'true');
    requestAnimationFrame(() => {
      menu.classList.add('is-open');
      (items[0] || menu).focus?.({ preventScroll: true });
    });

    activeMenu = { menu, trigger, lease, onClose: options.onClose };
    return { close: (r) => close(r), menu };
  }

  root.MenuSystem = { open, close, isOpen: () => Boolean(activeMenu) };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.MenuSystem;
})(typeof window !== 'undefined' ? window : globalThis);
