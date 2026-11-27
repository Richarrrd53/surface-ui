# Removal & Restore Motion

- **Design Intent**: Visual-only quadratic Bezier arc + 3D flip + scale motion toward a destination target, decoupled from business data deletion.
- **Dependencies**: `removal-motion.js`.
- **API**: `SurfaceUI.RemovalMotion.animate({ element, destination, signal?, duration: 900 })` -> `{ finished, cancel, geometry }`.
- **Maturity**: Stable
