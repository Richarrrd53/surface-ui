## Summary
Describe the change and why it is needed.

## Protected Interaction Contracts Checklist
- [ ] `SM-NEG-001`..`003` (Surface Morph material continuity, submenu styling, symmetric alignment) remain intact.
- [ ] `CORE-NEG-001`..`006` (Scoped reduced motion, Dialog blur/dimming separation, Overlay focus/inert, DynamicMask pruning, `window.SurfaceUI` isolation) remain intact.
- [ ] No host global fallbacks (`root.OverlayManager`, etc.) were reintroduced in core/components.
- [ ] No third-party runtime dependencies or unverified attribution were introduced.

## Verification
- [ ] `node scripts/validate-components.js`
- [ ] `node --test tests/unit/*.test.js tests/integration/*.test.js`
- [ ] `node scripts/run-browser-tests.js`
- [ ] `node scripts/package-skill.js --verify-unpack`
