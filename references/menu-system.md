# Menu System

- **Design Intent**: Lightweight dropdown/context menu with viewport collision detection, roving keyboard navigation, and optional `SurfaceMorph` upgrade (`mode: 'morph'`).
- **Dependencies**: `overlay-manager.js`, `assets/components/menu/menu.css`, `assets/components/menu/menu.js`.
- **API**:
  - `SurfaceUI.Menu.open(trigger, { content, align: 'start'|'center'|'end', role: 'menu', mode: 'light'|'morph', signal, onClose })`
  - `SurfaceUI.Menu.close(reason)` / `isOpen()`
- **Keyboard**: `ArrowUp`, `ArrowDown`, `Home`, `End`, `Escape`.
- **Secondary Menu & Portal Contract (`SM-NEG-002`, `SM-NEG-003`)**:
  - When delegating to `SurfaceMorph` (`mode: 'morph'`), level-2 submenus mount in `.surface-morph-submenu` and must inherit `.morph-item` capsule height (`min-height: 44px`), `padding: 10px 14px`, `border-radius: 999px`, hover/active/danger states, and theme tokens—never native browser button styles.
  - `.submenu-inner` must keep `padding: 0` because `SurfaceMorph` applies `padLeft`/`padTop` via `translate3d`.
- **Example**: [menu.html](../assets/examples/menu.html)
- **Maturity**: Stable
