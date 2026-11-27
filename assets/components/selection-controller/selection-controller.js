/**
 * Surface UI — Multi-Selection Controller
 * Generalized from StoryboardAI ProjectSelectionController.
 * - Desktop: long-press enter, Ctrl/Cmd toggle, Shift range, marquee box + auto-scroll, Escape exit
 * - Mobile: long-press enter, touch slide-select (never re-toggles same item in one gesture), preserves scroll
 * - ID-based selection independent of DOM order
 */
(function (global) {
  'use strict';
  if (global.SelectionController) return;

  const LONG_PRESS_MS = 450;
  const DESKTOP_MOVE_TOLERANCE = 8;
  const TOUCH_MOVE_TOLERANCE = 10;
  const MARQUEE_THRESHOLD = 6;
  const AUTO_SCROLL_EDGE = 44;
  const AUTO_SCROLL_SPEED = 12;

  const rectsIntersect = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

  function create(options = {}) {
    const {
      container,
      scrollContainer = container?.parentElement || container,
      itemSelector = '[data-select-id], [data-id]',
      getItemId = (el) => el?.dataset?.selectId || el?.dataset?.id || '',
      ignoreSelector = 'button, a, input, textarea, select, label, .surface-morph-surface, .su-selection-toolbar',
      getOrderedIds = () => {
        if (!container?.querySelectorAll) return [];
        return Array.from(container.querySelectorAll(itemSelector)).map(getItemId).filter(Boolean);
      },
      onChange = () => {}
    } = options;

    if (!container) {
      return {
        isActive: () => false, isSelected: () => false, getSelectedIds: () => [],
        select() {}, deselect() {}, toggle() {}, selectAll() {}, selectRange() {},
        clear() {}, syncItems() {}, handleItemClick: () => false, destroy() {}
      };
    }

    const doc = container.ownerDocument || global.document;
    const win = doc?.defaultView || global;
    const selected = new Set();
    let active = false, anchorId = null, suppressClickUntil = 0, destroyed = false;

    let pressTimer = null, pressPointerId = null, pressStart = null, pressItemId = null;
    let pressPointerType = 'mouse', longPressTriggered = false, touchDragSelecting = false;
    let touchDragBaseSelected = new Set(), touchDragClientX = 0, touchDragClientY = 0;
    let marqueeState = null, marqueeEl = null, autoScrollRaf = null;

    function syncDomClasses() {
      if (!container?.classList) return;
      container.classList.toggle('is-selection-mode', active);
      container.querySelectorAll?.(itemSelector).forEach((el) => {
        const id = String(getItemId(el) || '');
        const isSel = selected.has(id);
        el.classList.toggle('is-selected', isSel);
        el.setAttribute('aria-selected', isSel ? 'true' : 'false');
      });
    }

    function notify() {
      syncDomClasses();
      try { onChange({ active, selectedIds: Array.from(selected), count: selected.size }); } catch (_) {}
    }

    function select(id, { updateAnchor = true } = {}) {
      if (!id) return;
      const key = String(id);
      active = true;
      selected.add(key);
      if (updateAnchor) anchorId = key;
      notify();
    }

    function deselect(id) {
      if (!id) return;
      selected.delete(String(id));
      if (selected.size === 0) { active = false; anchorId = null; }
      notify();
    }

    function toggle(id, { updateAnchor = true } = {}) {
      if (!id) return;
      const key = String(id);
      if (selected.has(key)) deselect(key);
      else select(key, { updateAnchor });
    }

    function selectAll() {
      const ids = getOrderedIds().map(String).filter(Boolean);
      if (!ids.length) return;
      active = true;
      ids.forEach((id) => selected.add(id));
      anchorId = ids[ids.length - 1];
      notify();
    }

    function selectRange(toId) {
      const targetKey = String(toId || '');
      const ordered = getOrderedIds().map(String).filter(Boolean);
      const targetIdx = ordered.indexOf(targetKey);
      if (targetIdx === -1) return;
      active = true;
      const anchorIdx = anchorId ? ordered.indexOf(String(anchorId)) : -1;
      if (anchorIdx === -1) { selected.add(targetKey); anchorId = targetKey; notify(); return; }
      const start = Math.min(anchorIdx, targetIdx), end = Math.max(anchorIdx, targetIdx);
      for (let i = start; i <= end; i++) selected.add(ordered[i]);
      notify();
    }

    function clear() {
      if (!active && selected.size === 0) return;
      selected.clear(); active = false; anchorId = null; notify();
    }

    function syncItems(validIds) {
      const validSet = new Set((validIds || getOrderedIds()).map(String));
      let changed = false;
      for (const id of Array.from(selected)) {
        if (!validSet.has(id)) { selected.delete(id); changed = true; }
      }
      if (selected.size === 0 && active) { active = false; anchorId = null; changed = true; }
      if (changed) notify();
      else syncDomClasses();
    }

    function clearPressState() {
      if (pressTimer) { clearTimeout(pressTimer); pressTimer = null; }
      pressPointerId = null; pressStart = null; pressItemId = null;
      longPressTriggered = false; touchDragSelecting = false; touchDragBaseSelected.clear();
    }

    function applyTouchSweep(clientX, clientY) {
      const ordered = getOrderedIds();
      const targetEl = doc.elementFromPoint?.(clientX, clientY);
      const itemEl = targetEl?.closest?.(itemSelector);
      const hoverId = itemEl && container.contains(itemEl) ? getItemId(itemEl) : null;
      if (!hoverId || !pressItemId) return;
      const startIdx = ordered.indexOf(pressItemId);
      const endIdx = ordered.indexOf(hoverId);
      if (startIdx === -1 || endIdx === -1) return;
      selected.clear();
      touchDragBaseSelected.forEach((id) => selected.add(id));
      const lo = Math.min(startIdx, endIdx), hi = Math.max(startIdx, endIdx);
      for (let i = lo; i <= hi; i++) selected.add(ordered[i]);
      anchorId = hoverId;
      notify();
    }

    function ensureMarqueeEl() {
      if (marqueeEl && marqueeEl.parentNode) return marqueeEl;
      marqueeEl = doc.createElement('div');
      marqueeEl.className = 'su-selection-marquee';
      marqueeEl.style.cssText = 'position:fixed;pointer-events:none;z-index:500;border:1.5px solid var(--su-action-primary,#2563eb);background:rgba(37,99,235,0.12);border-radius:8px;display:none;';
      doc.body.appendChild(marqueeEl);
      return marqueeEl;
    }

    function updateMarquee() {
      if (!marqueeState) return;
      const box = {
        left: Math.min(marqueeState.startX, marqueeState.curX),
        top: Math.min(marqueeState.startY, marqueeState.curY),
        right: Math.max(marqueeState.startX, marqueeState.curX),
        bottom: Math.max(marqueeState.startY, marqueeState.curY)
      };
      const el = ensureMarqueeEl();
      el.style.display = 'block';
      el.style.left = `${box.left}px`; el.style.top = `${box.top}px`;
      el.style.width = `${box.right - box.left}px`; el.style.height = `${box.bottom - box.top}px`;

      selected.clear();
      marqueeState.baseSelected.forEach((id) => selected.add(id));
      container.querySelectorAll(itemSelector).forEach((item) => {
        const rect = item.getBoundingClientRect();
        if (rectsIntersect(box, rect)) {
          const id = getItemId(item);
          if (id) selected.add(id);
        }
      });
      active = selected.size > 0;
      notify();
    }

    function stopAutoScroll() {
      if (autoScrollRaf !== null) { win.cancelAnimationFrame(autoScrollRaf); autoScrollRaf = null; }
    }

    function runAutoScroll() {
      if (!marqueeState || !scrollContainer) { stopAutoScroll(); return; }
      const rect = scrollContainer.getBoundingClientRect();
      let dy = 0;
      if (marqueeState.curY < rect.top + AUTO_SCROLL_EDGE) dy = -AUTO_SCROLL_SPEED;
      else if (marqueeState.curY > rect.bottom - AUTO_SCROLL_EDGE) dy = AUTO_SCROLL_SPEED;
      if (dy !== 0) {
        scrollContainer.scrollTop += dy;
        updateMarquee();
        autoScrollRaf = win.requestAnimationFrame(runAutoScroll);
      } else {
        autoScrollRaf = null;
      }
    }

    function onPointerDown(e) {
      if (destroyed || e.button > 0) return;
      if (e.target?.closest?.(ignoreSelector)) return;
      const itemEl = e.target?.closest?.(itemSelector);
      const id = itemEl && container.contains(itemEl) ? getItemId(itemEl) : null;

      if (!id && e.pointerType === 'mouse') {
        marqueeState = {
          pointerId: e.pointerId, startX: e.clientX, startY: e.clientY,
          curX: e.clientX, curY: e.clientY, active: false,
          baseSelected: (e.ctrlKey || e.metaKey) ? new Set(selected) : new Set()
        };
        return;
      }

      if (!id) return;
      pressPointerId = e.pointerId;
      pressPointerType = e.pointerType || 'mouse';
      pressStart = { x: e.clientX, y: e.clientY };
      pressItemId = id;
      longPressTriggered = false;

      if (!active) {
        pressTimer = setTimeout(() => {
          longPressTriggered = true;
          suppressClickUntil = Date.now() + 500;
          if (pressPointerType === 'touch') {
            touchDragSelecting = true;
            touchDragBaseSelected = new Set(selected);
          }
          select(id);
        }, LONG_PRESS_MS);
      }
    }

    function onPointerMove(e) {
      if (marqueeState && e.pointerId === marqueeState.pointerId) {
        marqueeState.curX = e.clientX; marqueeState.curY = e.clientY;
        if (!marqueeState.active && Math.hypot(e.clientX - marqueeState.startX, e.clientY - marqueeState.startY) >= MARQUEE_THRESHOLD) {
          marqueeState.active = true;
        }
        if (marqueeState.active) {
          updateMarquee();
          if (autoScrollRaf === null) autoScrollRaf = win.requestAnimationFrame(runAutoScroll);
        }
        return;
      }

      if (pressPointerId === null || e.pointerId !== pressPointerId) return;
      if (touchDragSelecting) {
        if (e.cancelable) e.preventDefault();
        touchDragClientX = e.clientX; touchDragClientY = e.clientY;
        applyTouchSweep(touchDragClientX, touchDragClientY);
        return;
      }
      const tol = pressPointerType === 'touch' ? TOUCH_MOVE_TOLERANCE : DESKTOP_MOVE_TOLERANCE;
      if (pressStart && Math.hypot(e.clientX - pressStart.x, e.clientY - pressStart.y) > tol) {
        clearPressState();
      }
    }

    function onPointerUp(e) {
      if (marqueeState && e.pointerId === marqueeState.pointerId) {
        const wasActive = marqueeState.active;
        marqueeState = null;
        stopAutoScroll();
        if (marqueeEl) marqueeEl.style.display = 'none';
        if (wasActive) suppressClickUntil = Date.now() + 250;
        return;
      }
      if (pressPointerId === e.pointerId) clearPressState();
    }

    function onKeyDown(e) {
      if (e.key === 'Escape' && active) { e.preventDefault(); clear(); }
    }

    function handleItemClick(id, event) {
      if (Date.now() < suppressClickUntil) { event?.preventDefault?.(); return true; }
      if (!active && !event?.ctrlKey && !event?.metaKey && !event?.shiftKey) return false;
      event?.preventDefault?.();
      if (event?.shiftKey) selectRange(id);
      else toggle(id);
      return true;
    }

    container.addEventListener?.('pointerdown', onPointerDown);
    win.addEventListener?.('pointermove', onPointerMove, { passive: false });
    win.addEventListener?.('pointerup', onPointerUp);
    win.addEventListener?.('pointercancel', onPointerUp);
    doc.addEventListener?.('keydown', onKeyDown);

    return {
      isActive: () => active,
      isSelected: (id) => selected.has(String(id)),
      getSelectedIds: () => Array.from(selected),
      getCount: () => selected.size,
      select, deselect, toggle, selectAll, selectRange, clear, syncItems, handleItemClick,
      destroy() {
        destroyed = true;
        clearPressState();
        stopAutoScroll();
        marqueeEl?.remove();
        container.removeEventListener?.('pointerdown', onPointerDown);
        win.removeEventListener?.('pointermove', onPointerMove);
        win.removeEventListener?.('pointerup', onPointerUp);
        win.removeEventListener?.('pointercancel', onPointerUp);
        doc.removeEventListener?.('keydown', onKeyDown);
      }
    };
  }

  const su = global.SurfaceUI = global.SurfaceUI || {};
  const api = { create };
  su.Selection = api;
  if (!global.SelectionController) global.SelectionController = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
