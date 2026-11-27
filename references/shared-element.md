# Shared Element Transition

- **Design Intent**: FLIP transform-based visual clone transition between list/card elements and detail/lightbox views, interpolating position, scale, and border-radius.
- **Dependencies**: `shared-element.js`, optional `motion-coordinator.js`.
- **API**: `const session = SurfaceUI.SharedElement.launch(sourceEl, { aspectRatio?, targetRect?, duration?, radiusFrom?, radiusTo?, signal? })` -> `{ ready, reverse(), cancel() }`.
- **Example**: [shared-element.html](../assets/examples/shared-element.html)
- **Maturity**: Stable
