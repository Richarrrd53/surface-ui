# Bottom Sheet

- **Design Intent**: Mobile/desktop drawer with drag-to-dismiss, scrim, safe-area padding, and `OverlayManager` modal lease.
- **Dependencies**: `overlay-manager.js`, `gesture-motion.js`, `bottom-sheet.css`, `bottom-sheet.js`.
- **API**: `const sheet = SurfaceUI.BottomSheet.open({ label, content, onClose })` -> `{ close(reason), overlay, drawer }`.
- **Example**: [bottom-sheet.html](../assets/examples/bottom-sheet.html)
- **Maturity**: Newly implemented (basic open/drag-to-dismiss verified; multi-snap points array not yet implemented).
