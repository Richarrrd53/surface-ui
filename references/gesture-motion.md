# Gesture Motion Reference

- **Design Intent**: Shared pointer tracking, velocity sampling, rubber-band resistance, snap-point projection, and 4-substep semi-implicit Euler spring physics.
- **Required**: `assets/components/gesture-motion/gesture-motion.js`.
- **API**:
  - `SurfaceUI.Gesture.track(element, { onStart, onMove, onEnd })` -> `{ destroy() }`
  - `SurfaceUI.Gesture.rubberBand(raw, max = 12, sensitivity = 0.16)`
  - `SurfaceUI.Gesture.resolveSnap(value, velocity, points, inertiaFactor = 0.12)`
  - `SurfaceUI.Gesture.spring(initial, target, { stiffness: 220, damping: 24, mass: 1, threshold: 0.001, velocity, onUpdate, onComplete })` -> `{ cancel() }`
- **Scroll Conflict**: Call `event.preventDefault()` inside `onMove` only when `event.cancelable` and horizontal/sheet drag is active.
- **Example**: [gesture-motion.html](../assets/examples/gesture-motion.html)
- **Maturity**: Stable
