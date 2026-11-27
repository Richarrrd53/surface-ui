# Content Transition

- **Design Intent**: Router-agnostic page content fade/blur/scale transition with `AbortSignal` race-condition cancellation and `inert` protection while keeping App Shell stable.
- **Dependencies**: `content-transition.js`, optional `motion-coordinator.js`.
- **API**: `const s = SurfaceUI.ContentTransition.create({ content, loader?, signal?, blurPx: 18, outMs: 240, inMs: 360 })` -> `{ start(), complete(), cancel() }`.
- **Maturity**: Stable
