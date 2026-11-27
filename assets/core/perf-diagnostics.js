/**
 * Surface UI — Opt-in Performance Diagnostics
 * Disabled by default. Enable via ?perfDebug=1, localStorage 'surface_ui_perf_debug' = '1',
 * or PerfDiagnostics.enable(). Never fabricates unsupported browser metrics.
 */
(function (root) {
  'use strict';
  if (root.PerfDiagnostics) return;

  let manualEnabled = false;
  let longTaskObserver = null;
  const longTasks = [];
  const MAX_LONG_TASKS = 50;

  function isEnabled() {
    try {
      if (root.location?.search && root.location.search.includes('perfDebug=1')) return true;
      if (typeof localStorage !== 'undefined' && localStorage.getItem('surface_ui_perf_debug') === '1') return true;
    } catch (_) {}
    return Boolean(manualEnabled);
  }

  function startLongTaskObserver() {
    if (longTaskObserver || typeof root.PerformanceObserver !== 'function') return;
    try {
      const supported = root.PerformanceObserver.supportedEntryTypes || [];
      if (!supported.includes('longtask')) return;
      longTaskObserver = new root.PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          longTasks.push({
            startTime: Math.round(entry.startTime),
            duration: Math.round(entry.duration * 100) / 100
          });
          if (longTasks.length > MAX_LONG_TASKS) longTasks.shift();
        }
      });
      longTaskObserver.observe({ entryTypes: ['longtask'] });
    } catch (_) {}
  }

  function stopLongTaskObserver() {
    if (longTaskObserver) {
      longTaskObserver.disconnect();
      longTaskObserver = null;
    }
  }

  function percentile(sorted, p) {
    if (!sorted.length) return null;
    const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
    return Math.round(sorted[idx] * 100) / 100;
  }

  /**
   * Measure frame durations over a bounded window (e.g., during an interaction).
   * Stops automatically after durationMs; zero idle RAF.
   */
  function sampleFrames(durationMs = 1000) {
    return new Promise((resolve) => {
      if (typeof root.requestAnimationFrame !== 'function') {
        resolve({ available: false, reason: 'requestAnimationFrame unavailable' });
        return;
      }
      const deltas = [];
      let last = null;
      const start = root.performance?.now?.() ?? Date.now();
      function step(now) {
        if (last !== null) deltas.push(now - last);
        last = now;
        if (now - start >= durationMs) {
          const sorted = [...deltas].sort((a, b) => a - b);
          const droppedFrames = deltas.filter((d) => d > 20).length;
          resolve({
            available: true,
            sampleCount: deltas.length,
            p50Ms: percentile(sorted, 50),
            p95Ms: percentile(sorted, 95),
            p99Ms: percentile(sorted, 99),
            maxMs: sorted.length ? Math.round(sorted[sorted.length - 1] * 100) / 100 : null,
            droppedFrames
          });
          return;
        }
        root.requestAnimationFrame(step);
      }
      root.requestAnimationFrame(step);
    });
  }

  const su = root.SurfaceUI = root.SurfaceUI || {};

  function getSnapshot() {
    const motionSummary = su.Motion?.getActiveSummary?.() || null;
    const mem = root.performance?.memory
      ? {
          available: true,
          usedJSHeapMB: Math.round((root.performance.memory.usedJSHeapSize / (1024 * 1024)) * 100) / 100,
          totalJSHeapMB: Math.round((root.performance.memory.totalJSHeapSize / (1024 * 1024)) * 100) / 100
        }
      : { available: false };

    const longTaskSupported = typeof root.PerformanceObserver === 'function' &&
      Array.isArray(root.PerformanceObserver.supportedEntryTypes) &&
      root.PerformanceObserver.supportedEntryTypes.includes('longtask');

    return {
      enabled: isEnabled(),
      timestamp: Date.now(),
      runtime: {
        motion: motionSummary,
        deferredMotionTasks: su.Motion?.getDeferredCount?.() ?? 0,
        modalActive: Boolean(su.Overlay?.isModalActive?.()),
        popoverCount: su.Overlay?.getPopoverCount?.() ?? 0,
        memory: mem,
        longTasks: longTaskSupported ? { available: true, recent: [...longTasks] } : { available: false }
      }
    };
  }

  const PerfDiagnostics = {
    isEnabled,
    enable() {
      manualEnabled = true;
      try { localStorage.setItem('surface_ui_perf_debug', '1'); } catch (_) {}
      startLongTaskObserver();
      return getSnapshot();
    },
    disable() {
      manualEnabled = false;
      try { localStorage.removeItem('surface_ui_perf_debug'); } catch (_) {}
      stopLongTaskObserver();
    },
    sampleFrames,
    getSnapshot,
    clearLongTasks() { longTasks.length = 0; }
  };

  if (isEnabled()) startLongTaskObserver();

  su.PerfDiagnostics = PerfDiagnostics;
  if (!root.PerfDiagnostics) root.PerfDiagnostics = PerfDiagnostics;
  if (typeof module !== 'undefined' && module.exports) module.exports = PerfDiagnostics;
})(typeof window !== 'undefined' ? window : globalThis);
