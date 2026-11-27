/**
 * Surface UI — Bottom Sheet Controller
 * Newly implemented generic sheet with drag-to-dismiss, snap threshold,
 * OverlayManager modal lease, and keyboard/Escape support.
 */
(function (root) {
  'use strict';
  const su = root.SurfaceUI = root.SurfaceUI || {};
  if (su.BottomSheet) return;

  function open(options = {}) {
    const overlay = document.createElement('div');
    overlay.className = 'su-sheet-overlay';
    const scrim = document.createElement('div');
    scrim.className = 'su-sheet-scrim';
    scrim.setAttribute('aria-hidden', 'true');

    const drawer = document.createElement('section');
    drawer.className = 'su-sheet-drawer';
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-modal', 'true');
    if (options.label) drawer.setAttribute('aria-label', options.label);
    drawer.tabIndex = -1;

    const handle = document.createElement('div');
    handle.className = 'su-sheet-handle';
    handle.setAttribute('aria-hidden', 'true');

    const body = document.createElement('div');
    body.className = 'su-sheet-body';
    if (typeof options.content === 'string') body.innerHTML = options.content;
    else if (options.content) body.appendChild(options.content);

    drawer.append(handle, body);
    overlay.append(scrim, drawer);
    document.body.appendChild(overlay);

    let closed = false;
    const returnFocus = document.activeElement;
    const lease = su.Overlay?.acquire?.({
      overlay,
      panel: drawer,
      returnFocus,
      onEscape: () => close('escape')
    });

    const tracker = su.Gesture?.track(drawer, {
      onStart({ event }) {
        if (body.scrollTop > 0 && body.contains(event.target)) return;
        drawer.classList.add('is-dragging');
      },
      onMove({ dy, event }) {
        if (!drawer.classList.contains('is-dragging')) return;
        if (dy > 0) {
          if (event.cancelable) event.preventDefault();
          drawer.style.transform = `translate3d(0, ${dy}px, 0)`;
        }
      },
      onEnd({ dy, vy }) {
        if (!drawer.classList.contains('is-dragging')) return;
        drawer.classList.remove('is-dragging');
        const h = drawer.offsetHeight || 300;
        if (dy > h * 0.32 || vy > 700) {
          close('drag');
        } else {
          drawer.style.transform = '';
        }
      }
    });

    const onScrimClick = () => close('backdrop');
    scrim.addEventListener('click', onScrimClick);

    function close(reason = 'close') {
      if (closed) return;
      closed = true;
      overlay.classList.remove('is-open');
      drawer.style.transform = '';
      tracker?.destroy();
      scrim.removeEventListener('click', onScrimClick);
      setTimeout(() => {
        overlay.remove();
        lease?.release();
        options.onClose?.(reason);
      }, 300);
    }

    requestAnimationFrame(() => overlay.classList.add('is-open'));
    return { close, overlay, drawer };
  }

  const api = { open };
  su.BottomSheet = api;
  if (!root.BottomSheet) root.BottomSheet = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
