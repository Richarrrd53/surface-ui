/**
 * Surface UI — Adaptive Sidebar Controller
 * Manages expand/collapse state, ARIA attributes, and IconMotion binding.
 */
(function (root) {
  'use strict';
  const su = root.SurfaceUI = root.SurfaceUI || {};
  if (su.Sidebar) return;

  function mount(sidebarEl, options = {}) {
    if (!sidebarEl) return { destroy() {} };
    const toggleBtn = sidebarEl.querySelector(options.toggleSelector || '[data-sidebar-toggle]');
    let expanded = sidebarEl.dataset.expanded === 'true';

    function setExpanded(next) {
      expanded = Boolean(next);
      sidebarEl.dataset.expanded = String(expanded);
      toggleBtn?.setAttribute('aria-expanded', String(expanded));
      options.onToggle?.(expanded);
    }

    const onToggleClick = () => setExpanded(!expanded);
    toggleBtn?.addEventListener('click', onToggleClick);
    const unbindIcons = su.IconMotion?.bindContainer?.(sidebarEl);

    return {
      isExpanded: () => expanded,
      expand: () => setExpanded(true),
      collapse: () => setExpanded(false),
      toggle: () => setExpanded(!expanded),
      destroy() {
        toggleBtn?.removeEventListener('click', onToggleClick);
        unbindIcons?.();
      }
    };
  }

  const api = { mount };
  su.Sidebar = api;
  if (!root.AdaptiveSidebar) root.AdaptiveSidebar = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
