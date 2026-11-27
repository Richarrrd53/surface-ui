/**
 * Surface UI v0.2.0 — Dynamic Mask & Progressive Edge Blur Engine
 * Features:
 * - Vertical & horizontal scroll-driven CSS edge fade masks
 * - Multi-layer progressive edge blur (or lightweight single-tint fallback)
 * - Scroll-progress Blur Header coordination (capsule + subtitle collapse + --su-header-scroll-progress)
 * - Bottom navigation edge coordination (setNavigation)
 * - Granular dirty flags, Read -> Compute -> Write batching, cache-before-write
 * - MotionCoordinator ('normal' | 'coalesce' | 'defer') integration & full destroy()
 */
(function (root, doc) {
  'use strict';
  const su = root.SurfaceUI = root.SurfaceUI || {};
  if (su.DynamicMask) return;

  const instances = new Map();
  const blurHosts = new WeakMap();
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const edgePattern = { topBase: 48, topTransition: 24, bottomBase: 88, bottomExtension: 64 };
  let bottomNavigation = { enabled: false, progress: 1, extent: 152 };
  let motionMode = 'normal';
  let deferredSyncNeeded = false;

  class DynamicMask {
    constructor(element, options = {}) {
      this.element = element;
      this.options = Object.assign({
        maskSize: 36,
        direction: 'vertical',
        edgeMode: 'auto',
        scrollElement: null,
        header: null,
        edgeBlur: 'auto', // 'auto' | 'progressive' | 'lightweight' | 'none'
        activeClass: 'has-dynamic-mask',
        keepMaskOnFocus: false
      }, options);

      if (element.dataset) {
        if (element.dataset.maskSize) {
          const s = parseFloat(element.dataset.maskSize);
          if (!Number.isNaN(s)) this.options.maskSize = s;
        }
        if (element.dataset.maskDirection) this.options.direction = element.dataset.maskDirection;
        if (element.dataset.maskEdges) this.options.edgeMode = element.dataset.maskEdges;
        if (element.dataset.maskKeepOnFocus === 'true') this.options.keepMaskOnFocus = true;
      }

      this.scrollElement = typeof this.options.scrollElement === 'string'
        ? doc.querySelector(this.options.scrollElement) || this.element
        : (this.options.scrollElement || this.element);
      this.header = typeof this.options.header === 'string'
        ? doc.querySelector(this.options.header)
        : this.options.header;

      this.rafId = null;
      this.destroyed = false;
      this.scrollDirty = true;
      this.geometryDirty = true;
      this.maskStyleDirty = true;
      this.edges = new Map();
      this._edgeCache = new Map();
      this._lastMaskKey = null;
      this._maskCleared = false;
      this._lastHeaderScrolled = null;
      this._lastHeaderProg = null;
      this.overlayHost = this.element.parentElement || doc.body;

      this.onScroll = () => {
        this.scrollDirty = true;
        this.maskStyleDirty = true;
        this.scheduleUpdate();
      };
      this.onFocus = () => {
        this.maskStyleDirty = true;
        this.scheduleUpdate();
      };
      this.onVisibility = () => {
        if (doc.hidden && this.rafId !== null) {
          root.cancelAnimationFrame(this.rafId);
          this.rafId = null;
        } else if (!doc.hidden) {
          this.geometryDirty = true;
          this.scrollDirty = true;
          this.maskStyleDirty = true;
          this.scheduleUpdate();
        }
      };

      this.init();
    }

    init() {
      if (!this.element || !this.scrollElement) return;
      this.element.classList.add(this.options.activeClass);
      this.scrollElement.addEventListener('scroll', this.onScroll, { passive: true });
      this.scrollElement.addEventListener('focusin', this.onFocus);
      this.scrollElement.addEventListener('focusout', this.onFocus);
      doc.addEventListener('visibilitychange', this.onVisibility);

      if (typeof root.ResizeObserver === 'function') {
        this.resizeObserver = new root.ResizeObserver(() => {
          if (motionMode === 'defer') { deferredSyncNeeded = true; return; }
          this.geometryDirty = true;
          this.maskStyleDirty = true;
          this.scheduleUpdate();
        });
        this.resizeObserver.observe(this.element);
        if (this.scrollElement !== this.element) this.resizeObserver.observe(this.scrollElement);
      }

      if (typeof root.MutationObserver === 'function') {
        this.mutationObserver = new root.MutationObserver((records) => {
          if (motionMode === 'defer') { deferredSyncNeeded = true; return; }
          const relevant = records.some((r) => !r.target?.classList?.contains?.('progressive-edge-blur'));
          if (!relevant) return;
          this.maskStyleDirty = true;
          this.scheduleUpdate();
        });
        this.mutationObserver.observe(this.scrollElement, { childList: true, subtree: true });
      }

      if (this.header) {
        const subs = this.header.querySelectorAll('.su-blur-header__subtitle');
        subs.forEach((sub) => sub.style.setProperty('--header-sub-height', `${sub.scrollHeight}px`));
      }

      this.update();
    }

    scheduleUpdate() {
      if (this.destroyed || this.rafId !== null || doc.hidden) return;
      if (motionMode === 'defer') { deferredSyncNeeded = true; return; }
      this.rafId = root.requestAnimationFrame(() => {
        this.rafId = null;
        this.update();
      });
    }

    _measureGeometry() {
      const bounds = this.element.getBoundingClientRect?.() || { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
      const hostBounds = this.overlayHost?.getBoundingClientRect?.() || bounds;
      this.rect = {
        left: bounds.left,
        top: bounds.top,
        right: bounds.right,
        bottom: bounds.bottom,
        width: Math.max(0, bounds.width),
        height: Math.max(0, bounds.height)
      };
      this.hostGeometry = {
        left: hostBounds.left,
        top: hostBounds.top,
        scaleX: this.overlayHost?.offsetWidth ? hostBounds.width / this.overlayHost.offsetWidth || 1 : 1,
        scaleY: this.overlayHost?.offsetHeight ? hostBounds.height / this.overlayHost.offsetHeight || 1 : 1,
        clientLeft: this.overlayHost?.clientLeft || 0,
        clientTop: this.overlayHost?.clientTop || 0,
        scrollLeft: this.overlayHost?.scrollLeft || 0,
        scrollTop: this.overlayHost?.scrollTop || 0
      };
      this.geometryDirty = false;
    }

    renderEdge(edge, extent, rect) {
      if (this.options.edgeBlur === 'none') return;
      let layers = this.edges.get(edge);
      if (!layers && extent <= 0) return;

      if (!layers) {
        if (!this.blurHostRegistered && this.overlayHost) {
          let host = blurHosts.get(this.overlayHost);
          if (!host) {
            host = { count: 0, positioned: root.getComputedStyle?.(this.overlayHost)?.position === 'static' };
            blurHosts.set(this.overlayHost, host);
            if (host.positioned) this.overlayHost.classList.add('progressive-edge-host');
          }
          host.count++;
          this.blurHostRegistered = true;
        }
        const tier = su.Motion?.getQualityTier?.() || 'full';
        const useLight = this.options.edgeBlur === 'lightweight' || (this.options.edgeBlur === 'auto' && tier === 'lightweight');
        const blurSteps = useLight ? [0] : [1.5, 4, 8, 0];
        const axis = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' }[edge];
        const masks = ['#000 0%, #000 65%, transparent 100%', '#000 0%, #000 25%, transparent 75%', '#000 0%, transparent 48%'];

        layers = blurSteps.map((blur, index) => {
          const layer = doc.createElement('div');
          layer.className = `progressive-edge-blur progressive-edge-blur--${edge}${blur === 0 ? ' progressive-edge-blur--tint' : ''}`;
          layer.setAttribute('aria-hidden', 'true');
          layer.style.setProperty('--edge-blur', `${blur}px`);
          if (blur !== 0) {
            const mask = `linear-gradient(to ${axis}, ${masks[index]})`;
            layer.style.maskImage = mask;
            layer.style.webkitMaskImage = mask;
          }
          this.overlayHost?.appendChild?.(layer);
          return layer;
        });
        this.edges.set(edge, layers);
      }

      const vertical = edge === 'top' || edge === 'bottom';
      extent = Math.min(extent, (vertical ? rect.height : rect.width) / 2);
      const visible = extent > 0 && rect.width > 0 && rect.height > 0;
      const visStr = visible ? 'visible' : 'hidden';
      const host = this.hostGeometry || { left: 0, top: 0, scaleX: 1, scaleY: 1, clientLeft: 0, clientTop: 0, scrollLeft: 0, scrollTop: 0 };
      const leftPx = (edge === 'right' ? rect.right - extent : rect.left) - host.left;
      const topPx = (edge === 'bottom' ? rect.bottom - extent : rect.top) - host.top;
      const leftStr = `${(leftPx / host.scaleX - host.clientLeft + host.scrollLeft).toFixed(2)}px`;
      const topStr = `${(topPx / host.scaleY - host.clientTop + host.scrollTop).toFixed(2)}px`;
      const widthStr = `${((vertical ? rect.width : extent) / host.scaleX).toFixed(2)}px`;
      const heightStr = `${((vertical ? extent : rect.height) / host.scaleY).toFixed(2)}px`;

      const prev = this._edgeCache.get(edge);
      if (prev && prev.vis === visStr && (!visible || (prev.left === leftStr && prev.top === topStr && prev.width === widthStr && prev.height === heightStr))) {
        return;
      }
      for (const layer of layers) {
        const s = layer.style;
        s.visibility = visStr;
        if (visible) {
          s.left = leftStr;
          s.top = topStr;
          s.width = widthStr;
          s.height = heightStr;
        }
      }
      this._edgeCache.set(edge, { vis: visStr, left: leftStr, top: topStr, width: widthStr, height: heightStr });
    }

    update() {
      if (this.destroyed) return;
      const el = this.scrollElement;
      if (!el || el.isConnected === false) { this.destroy(); return; }
      if (motionMode === 'defer') { deferredSyncNeeded = true; return; }

      // Phase 1: Batch DOM Read
      const isHoriz = this.options.direction === 'horizontal';
      const scrollPos = isHoriz ? el.scrollLeft : el.scrollTop;
      const clientSize = isHoriz ? el.clientWidth : el.clientHeight;
      const scrollSize = isHoriz ? el.scrollWidth : el.scrollHeight;
      const maxScroll = Math.max(0, scrollSize - clientSize);
      if (this.geometryDirty || !this.rect) this._measureGeometry();

      const active = doc.activeElement;
      const hasFocusInside = !this.options.keepMaskOnFocus && active && el.contains(active) && active.matches?.('input, textarea, select, [contenteditable="true"]');

      // Phase 2: Compute
      const M = Math.max(8, Number(this.options.maskSize) || 36);
      const startOverflow = clamp(scrollPos, 0, maxScroll);
      const endOverflow = clamp(maxScroll - scrollPos, 0, maxScroll);
      const headerProgress = maxScroll > 1 ? clamp(scrollPos / 64, 0, 1) : 0;

      // Phase 3: Batch DOM Write
      if (this.header) {
        const progStr = headerProgress.toFixed(3);
        if (this._lastHeaderProg !== progStr) {
          this._lastHeaderProg = progStr;
          this.header.style.setProperty('--su-header-scroll-progress', progStr);
        }
        const scrolled = maxScroll > 1 && scrollPos > 4;
        if (this._lastHeaderScrolled !== scrolled) {
          this._lastHeaderScrolled = scrolled;
          this.header.classList.toggle('is-content-scrolled', scrolled);
        }
      }

      if (!isHoriz && this.header && this.rect.width > 0) {
        const topExtent = maxScroll <= 1 ? 0 : Math.min(edgePattern.topBase, scrollPos);
        const bottomExtent = maxScroll <= 1 || !bottomNavigation.enabled
          ? 0
          : Math.min(edgePattern.bottomBase * bottomNavigation.progress, maxScroll - scrollPos);
        this.renderEdge('top', topExtent, this.rect);
        this.renderEdge('bottom', bottomExtent, this.rect);
      }

      if (hasFocusInside || maxScroll <= 1) {
        this.clearMask();
        return;
      }

      if (isHoriz) this.applyHorizontalMask(startOverflow, endOverflow, M);
      else this.applyVerticalMask(startOverflow, endOverflow, M);
    }

    applyVerticalMask(overflowTop, overflowBottom, M) {
      const hasTop = overflowTop > 0.5;
      const hasBottom = overflowBottom > 0.5;
      if (!hasTop && !hasBottom) { this.clearMask(); return; }

      const topStops = hasTop
        ? (overflowTop < M
          ? `rgba(0, 0, 0, ${((M - overflowTop) / M).toFixed(4)}) 0px, black ${Math.max(1, Math.round(overflowTop))}px`
          : `transparent 0px, black ${M}px`)
        : 'black 0px';

      const bottomStops = hasBottom
        ? (overflowBottom < M
          ? `black calc(100% - ${Math.max(1, Math.round(overflowBottom))}px), rgba(0, 0, 0, ${((M - overflowBottom) / M).toFixed(4)}) 100%`
          : `black calc(100% - ${M}px), transparent 100%`)
        : 'black 100%';

      const maskVal = `linear-gradient(to bottom, ${topStops}, ${bottomStops})`;
      const cacheKey = `v|${maskVal}`;
      if (this._lastMaskKey === cacheKey) return;
      this._lastMaskKey = cacheKey;
      this._maskCleared = false;
      this.element.style.setProperty('-webkit-mask-image', maskVal);
      this.element.style.setProperty('mask-image', maskVal);
    }

    applyHorizontalMask(overflowLeft, overflowRight, M) {
      const hasLeft = overflowLeft > 0.5;
      const hasRight = overflowRight > 0.5;
      if (!hasLeft && !hasRight) { this.clearMask(); return; }

      const leftStops = hasLeft
        ? (overflowLeft < M
          ? `rgba(0, 0, 0, ${((M - overflowLeft) / M).toFixed(4)}) 0px, black ${Math.max(1, Math.round(overflowLeft))}px`
          : `transparent 0px, black ${M}px`)
        : 'black 0px';

      const rightStops = hasRight
        ? (overflowRight < M
          ? `black calc(100% - ${Math.max(1, Math.round(overflowRight))}px), rgba(0, 0, 0, ${((M - overflowRight) / M).toFixed(4)}) 100%`
          : `black calc(100% - ${M}px), transparent 100%`)
        : 'black 100%';

      const maskVal = `linear-gradient(to right, ${leftStops}, ${rightStops})`;
      const cacheKey = `h|${maskVal}`;
      if (this._lastMaskKey === cacheKey) return;
      this._lastMaskKey = cacheKey;
      this._maskCleared = false;
      this.element.style.setProperty('-webkit-mask-image', maskVal);
      this.element.style.setProperty('mask-image', maskVal);
    }

    clearMask() {
      if (this._maskCleared) return;
      this._maskCleared = true;
      this._lastMaskKey = null;
      this.element.style.removeProperty('mask-image');
      this.element.style.removeProperty('-webkit-mask-image');
    }

    destroy() {
      if (this.destroyed) return;
      this.destroyed = true;
      if (this.rafId !== null) root.cancelAnimationFrame(this.rafId);
      this.scrollElement?.removeEventListener('scroll', this.onScroll);
      this.scrollElement?.removeEventListener('focusin', this.onFocus);
      this.scrollElement?.removeEventListener('focusout', this.onFocus);
      doc.removeEventListener('visibilitychange', this.onVisibility);
      this.resizeObserver?.disconnect();
      this.mutationObserver?.disconnect();
      this.edges.forEach((layers) => layers.forEach((l) => l.remove()));
      this.edges.clear();
      this._edgeCache.clear();
      const host = blurHosts.get(this.overlayHost);
      if (this.blurHostRegistered && host && --host.count === 0) {
        if (host.positioned) this.overlayHost.classList.remove('progressive-edge-host');
        blurHosts.delete(this.overlayHost);
      }
      this.clearMask();
      this.element?.classList?.remove(this.options.activeClass);
      instances.delete(this.element);
    }
  }

  function pruneDetached() {
    instances.forEach((inst) => {
      if (inst.element?.isConnected === false || inst.scrollElement?.isConnected === false) inst.destroy();
    });
  }

  const DynamicMaskSystem = {
    attach(element, options = {}) {
      if (!element) return null;
      pruneDetached();
      if (instances.has(element)) {
        const inst = instances.get(element);
        inst.update();
        return inst;
      }
      const instance = new DynamicMask(element, options);
      instances.set(element, instance);
      return instance;
    },
    detach(element) { instances.get(element)?.destroy(); },
    setNavigation(edge, state = {}) {
      if (edge !== 'bottom') return;
      bottomNavigation = {
        enabled: state.enabled === true,
        progress: clamp(Number(state.progress ?? 1), 0, 1),
        extent: Number(state.extent) || 152
      };
      instances.forEach((inst) => { if (inst.options.direction !== 'horizontal') inst.scheduleUpdate(); });
    },
    setMotionMode(mode) {
      if (mode !== 'normal' && mode !== 'coalesce' && mode !== 'defer') return;
      motionMode = mode;
      if (mode === 'normal' && deferredSyncNeeded) {
        deferredSyncNeeded = false;
        pruneDetached();
        instances.forEach((inst) => inst.scheduleUpdate());
      }
    },
    getMotionMode: () => motionMode,
    getInstanceCount: () => instances.size
  };

  su.DynamicMask = DynamicMaskSystem;
  if (!root.DynamicMaskSystem) root.DynamicMaskSystem = DynamicMaskSystem;
  if (typeof module !== 'undefined' && module.exports) module.exports = DynamicMaskSystem;
})(typeof window !== 'undefined' ? window : globalThis, typeof document !== 'undefined' ? document : {});
