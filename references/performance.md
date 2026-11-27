# Performance & Render Lifecycle Guide

## Core Invariants

1. **Zero Idle RAF**: Neither `MotionCoordinator`, `DynamicMaskSystem`, `MathCurveLoader`, nor `PerfDiagnostics` runs a background `requestAnimationFrame` loop when idle or when `document.hidden === true`.
2. **Read -> Compute -> Write**: Batch all DOM measurements (`getBoundingClientRect`, `scrollTop`, `clientHeight`) before any style or class mutations to avoid forced synchronous layout.
3. **Cache Before Write**: Compare computed style keys (e.g. `DynamicMask._lastMaskKey`, `SurfaceMorph._frameCache`) before writing `element.style`.
4. **Independent Scrim & Panel**: Never animate `opacity` on a shared dialog parent wrapper—it forces offscreen compositing and opacity bleed while scaling. Animate `scrim` opacity and `panel` scale independently.
5. **DOM Identity Preservation**: Never rebuild interactive containers with `innerHTML` during background SWR/prefetch updates; use keyed incremental updates so active triggers and `OverlayManager` leases are not destroyed.
6. **Backdrop Blur Budget**: Never stack multiple `backdrop-filter` layers over animating regions. Under `prefers-reduced-transparency: reduce` or `[data-opaque-surfaces]`, fall back to solid surfaces.

## MotionCoordinator Modes

- `normal`: Full dynamic mask & decorative updates.
- `coalesce`: Skips non-essential header layout recalculations during sidebar resize.
- `defer`: Suspends `DynamicMaskSystem` updates during `SurfaceMorph`, `Dialog`, or `SharedElementTransition`, flushing once active motion ends.
