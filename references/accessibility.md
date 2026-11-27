# Accessibility & Reduced Motion

## Keyboard & Focus Contracts

- **Dialogs & Bottom Sheets**: Managed by `OverlayManager.acquire()`. Traps `Tab` / `Shift+Tab`, sets `inert` on sibling `document.body` children, closes on `Escape` (unless `alert` or `busy`), and restores focus to `returnFocus` on close.
- **Menus & Surface Morph**: Managed by `OverlayManager.acquirePopover()`. Supports `ArrowUp` / `ArrowDown` / `Home` / `End` roving focus, `Escape` to close (or retract submenu first), and dismisses on outside click or focus-out.
- **Capsule Choice / Segmented Control**: `ChoiceGroup.mount()` sets `role="radiogroup"` / `role="radio"`, `aria-checked`, and roving `tabIndex`.
- **Touch Targets**: All interactive buttons and icon buttons expand to at least `44px` on `@media (pointer: coarse)`.

## Reduced Motion (`prefers-reduced-motion: reduce)`)

- `motion.css` collapses CSS transition/animation durations to `0.01ms`.
- `SurfaceMorph`, `DialogService`, `SharedElementTransition`, and `ContentTransition` settle immediately without spring/blur motion.
- `MathCurveLoader` renders a static single frame of the mathematical curve without particle animation loops.
