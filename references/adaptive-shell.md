# Adaptive Sidebar & App Shell

- **Design Intent**: Collapsible icon-to-expanded sidebar (`.su-sidebar`) paired with `.su-shell__canvas` using CSS variable width transitions without full-page layout thrashing.
- **Dependencies**: `tokens.css`, `sidebar.css`, `sidebar.js`, optional `icon-motion.js`.
- **API**: `SurfaceUI.Sidebar.mount(sidebarEl, { toggleSelector?, onToggle })` -> `{ isExpanded(), expand(), collapse(), toggle(), destroy() }`.
- **Example**: [complete-app-shell.html](../assets/examples/complete-app-shell.html)
- **Maturity**: Stable
