/**
 * Surface UI — Press & Spring Feedback
 * Reusable press scale, elastic release, and optional haptic adapter.
 */
(function (root) {
  'use strict';
  if (root.PressFeedback) return;

  const PRESETS = {
    subtle: { pressScale: 0.985, releaseDuration: 220, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    standard: { pressScale: 0.96, releaseDuration: 300, easing: 'cubic-bezier(0.33, 1.53, 0.69, 0.99)' },
    expressive: { pressScale: 0.93, releaseDuration: 420, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' }
  };

  function isReducedMotion() {
    return Boolean(root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
  }

  function attach(element, options = {}) {
    if (!element) return { destroy() {} };
    const preset = PRESETS[options.intensity || 'standard'] || PRESETS.standard;
    const pressScale = Number.isFinite(options.pressScale) ? options.pressScale : preset.pressScale;
    const haptic = typeof options.haptic === 'function'
      ? options.haptic
      : (options.haptic === true ? (ms) => { try { root.navigator?.vibrate?.(ms); } catch (_) {} } : null);

    let activeAnim = null;
    let pressed = false;

    const onDown = (e) => {
      if (element.disabled || element.getAttribute?.('aria-disabled') === 'true') return;
      if (e.button > 0) return;
      pressed = true;
      if (haptic) haptic(8);
      if (isReducedMotion() || typeof element.animate !== 'function') return;
      activeAnim?.cancel();
      activeAnim = element.animate(
        [{ transform: 'scale(1)' }, { transform: `scale(${pressScale})` }],
        { duration: 110, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)', fill: 'forwards' }
      );
    };

    const release = () => {
      if (!pressed) return;
      pressed = false;
      if (isReducedMotion() || typeof element.animate !== 'function') {
        activeAnim?.cancel();
        return;
      }
      const currentTransform = root.getComputedStyle?.(element)?.transform;
      const from = currentTransform && currentTransform !== 'none' ? currentTransform : `scale(${pressScale})`;
      activeAnim?.cancel();
      activeAnim = element.animate(
        [{ transform: from }, { transform: 'scale(1)' }],
        { duration: preset.releaseDuration, easing: preset.easing, fill: 'none' }
      );
      activeAnim.onfinish = () => { activeAnim = null; };
    };

    element.addEventListener('pointerdown', onDown);
    element.addEventListener('pointerup', release);
    element.addEventListener('pointercancel', release);
    element.addEventListener('pointerleave', release);

    return {
      destroy() {
        activeAnim?.cancel();
        element.removeEventListener('pointerdown', onDown);
        element.removeEventListener('pointerup', release);
        element.removeEventListener('pointercancel', release);
        element.removeEventListener('pointerleave', release);
      }
    };
  }

  root.PressFeedback = { attach, PRESETS };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.PressFeedback;
})(typeof window !== 'undefined' ? window : globalThis);
