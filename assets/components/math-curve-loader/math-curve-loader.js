/**
 * Surface UI — Math Curve Loader
 * Rose Curve (r = a cos(kθ)) & Lissajous Curve SVG particle-trail loader.
 * Respects IntersectionObserver, visibilitychange, and prefers-reduced-motion.
 */
(function (root) {
  'use strict';
  if (root.MathCurveLoader) return;

  const SVG_NS = 'http://www.w3.org/2000/svg';

  const CURVES = {
    rose: {
      name: 'Rose Curve',
      point(progress, detailScale, cfg) {
        const t = progress * Math.PI * 2;
        const a = cfg.roseA + detailScale * cfg.roseABoost;
        const k = Math.round(cfg.roseK);
        const r = a * (cfg.roseBreathBase + detailScale * cfg.roseBreathBoost) * Math.cos(k * t);
        return { x: 50 + Math.cos(t) * r * cfg.roseScale, y: 50 + Math.sin(t) * r * cfg.roseScale };
      }
    },
    lissajous: {
      name: 'Lissajous Curve',
      point(progress, detailScale, cfg) {
        const t = progress * Math.PI * 2;
        const amp = 32 + detailScale * 4;
        return {
          x: 50 + amp * Math.sin(3 * t + Math.PI / 4),
          y: 50 + amp * Math.sin(2 * t)
        };
      }
    }
  };

  function createSvgMarkup() {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.classList.add('math-loader-svg');
    const group = document.createElementNS(SVG_NS, 'g');
    group.classList.add('math-loader-group');
    const path = document.createElementNS(SVG_NS, 'path');
    path.classList.add('math-loader-path');
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-opacity', '0.16');
    path.setAttribute('stroke-linecap', 'round');
    group.appendChild(path);
    svg.appendChild(group);
    return { svg, group, path };
  }

  function init(options = {}) {
    if (options.signal?.aborted) return null;
    const cfg = Object.assign({
      curve: 'rose',
      rotate: true,
      particleCount: options.compact ? 78 : 150,
      trailSpan: 0.32,
      durationMs: 5400,
      rotationDurationMs: 28000,
      pulseDurationMs: 4600,
      strokeWidth: 4.5,
      roseA: 9.2,
      roseABoost: 0.6,
      roseBreathBase: 0.72,
      roseBreathBoost: 0.28,
      roseK: 5,
      roseScale: 3.25
    }, options);

    const curveImpl = typeof cfg.point === 'function' ? { point: cfg.point } : (CURVES[cfg.curve] || CURVES.rose);
    const scope = options.root || document;
    const motionQuery = root.matchMedia?.('(prefers-reduced-motion: reduce)');
    let reducedMotion = Boolean(motionQuery?.matches);
    let inView = true, animId = null, stopped = false;

    const svgEls = Array.from(scope.querySelectorAll('.math-loader-svg'));
    if (!svgEls.length && options.container) {
      const created = createSvgMarkup();
      options.container.appendChild(created.svg);
      svgEls.push(created.svg);
    }

    const loaders = svgEls.map((svg) => {
      let group = svg.querySelector('.math-loader-group');
      let path = svg.querySelector('.math-loader-path');
      if (!group || !path) return null;
      group.querySelectorAll('circle').forEach((c) => c.remove());
      path.setAttribute('stroke-width', String(cfg.strokeWidth));
      const particles = Array.from({ length: cfg.particleCount }, () => {
        const c = document.createElementNS(SVG_NS, 'circle');
        c.setAttribute('fill', 'currentColor');
        group.appendChild(c);
        return c;
      });
      return { svg, group, path, particles };
    }).filter(Boolean);

    if (!loaders.length) return null;

    const visibleLoaders = new Set(loaders.map((l) => l.svg));
    const visObserver = typeof root.IntersectionObserver === 'function'
      ? new root.IntersectionObserver((entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) visibleLoaders.add(entry.target);
            else visibleLoaders.delete(entry.target);
          }
          inView = visibleLoaders.size > 0;
          onVisibility();
        })
      : null;
    loaders.forEach((l) => visObserver?.observe(l.svg));

    const startedAt = root.performance?.now?.() ?? Date.now();

    function stop() {
      if (stopped) return;
      stopped = true;
      if (animId !== null) root.cancelAnimationFrame(animId);
      animId = null;
      document.removeEventListener('visibilitychange', onVisibility);
      motionQuery?.removeEventListener?.('change', onMotion);
      visObserver?.disconnect();
      options.signal?.removeEventListener('abort', stop);
      loaders.forEach((l) => l.particles.forEach((p) => p.remove()));
    }

    function onVisibility() {
      if (animId !== null) root.cancelAnimationFrame(animId);
      animId = null;
      if (!stopped && !document.hidden && inView && !reducedMotion) animId = root.requestAnimationFrame(render);
    }

    function onMotion() {
      reducedMotion = Boolean(motionQuery.matches);
      onVisibility();
      if (reducedMotion && !document.hidden) render(root.performance?.now?.() ?? Date.now());
    }

    document.addEventListener('visibilitychange', onVisibility);
    motionQuery?.addEventListener?.('change', onMotion);
    options.signal?.addEventListener('abort', stop, { once: true });

    function render(now) {
      animId = null;
      if (stopped) return;
      if (loaders.every((l) => l.svg.isConnected === false)) { stop(); return; }
      const time = now - startedAt;
      const progress = (time % cfg.durationMs) / cfg.durationMs;
      const pulseAngle = ((time % cfg.pulseDurationMs) / cfg.pulseDurationMs) * Math.PI * 2;
      const detailScale = 0.52 + ((Math.sin(pulseAngle + 0.55) + 1) / 2) * 0.48;
      const rotation = cfg.rotate ? -((time % cfg.rotationDurationMs) / cfg.rotationDurationMs) * 360 : 0;

      const steps = 240;
      const d = Array.from({ length: steps + 1 }, (_, i) => {
        const pt = curveImpl.point(i / steps, detailScale, cfg);
        return `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`;
      }).join(' ');

      loaders.forEach((l) => {
        l.group.setAttribute('transform', `rotate(${rotation.toFixed(2)} 50 50)`);
        l.path.setAttribute('d', d);
        l.particles.forEach((node, idx) => {
          const tailOffset = idx / Math.max(1, cfg.particleCount - 1);
          const pProg = (((progress - tailOffset * cfg.trailSpan) % 1) + 1) % 1;
          const pt = curveImpl.point(pProg, detailScale, cfg);
          const fade = Math.pow(1 - tailOffset, 0.56);
          node.setAttribute('cx', pt.x.toFixed(2));
          node.setAttribute('cy', pt.y.toFixed(2));
          node.setAttribute('r', (0.9 + fade * 2.7).toFixed(2));
          node.setAttribute('opacity', (0.04 + fade * 0.96).toFixed(3));
        });
      });

      if (!reducedMotion && !document.hidden && inView) animId = root.requestAnimationFrame(render);
    }

    render(startedAt);
    return { stop };
  }

  root.MathCurveLoader = { init, CURVES };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.MathCurveLoader;
})(typeof window !== 'undefined' ? window : globalThis);
