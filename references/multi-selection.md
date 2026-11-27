# Multi-Selection & Selection Toolbar

- **Design Intent**: ID-based multi-selection independent of DOM order, supporting desktop marquee + auto-scroll, Shift range, Ctrl/Cmd toggle, Escape exit, and mobile touch-sweep.
- **Dependencies**: `selection-controller.js`, `selection-toolbar.css`.
- **API**: `const ctrl = SurfaceUI.Selection.create({ container, scrollContainer?, itemSelector?, getItemId?, getOrderedIds?, onChange })`.
- **Methods**: `select`, `deselect`, `toggle`, `selectAll`, `selectRange`, `clear`, `syncItems`, `handleItemClick`, `destroy`.
- **Example**: [multi-selection.html](../assets/examples/multi-selection.html)
- **Maturity**: Stable
