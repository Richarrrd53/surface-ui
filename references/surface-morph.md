# Surface Morph Reference

## Design & Physics

Surface Morph transforms a trigger button into a floating menu or popover via a continuous 3-blob Signed Distance Field (SDF):
- **Blob A**: Trigger capsule droplet that shrinks and translates toward the menu anchor.
- **Blob M**: Neck bridge droplet with dynamic smooth-min (`sminQuad`, `kAM`, `kMB`) that connects Blob A and Blob B without visual tearing.
- **Blob B**: Target menu body that emerges, expands along tuned X/Y curves, and crossfades into the settled DOM surface (`--morph-terminal-material`).

Motion is driven by a 4-substep semi-implicit Euler spring (`stiffness: 195`, `damping: 24.5` open; `235 / 27.5` close).

## API

```js
const handle = SurfaceMorph.open(triggerEl, {
  content: menuDomNode,
  width: 240,
  align: 'center',      // 'start' | 'center' | 'end'
  direction: 'auto',    // 'auto' | 'down' | 'up'
  material: 'reading',  // 'reading' | 'acrylic' | 'solid' | 'dark'
  radius: 24,
  stiffness: 195,
  damping: 24.5,
  onOpened: (menu) => {},
  onClosing: (reason) => {},
  onClose: (reason) => {}
});

// Level-2 Submenu (keeps same session, recedes Blob B to 0.925x)
SurfaceMorph.openSubmenu(triggerRowEl, { content: subNode });
SurfaceMorph.closeSubmenu();
handle.close('action');
```

## Long-Press & Slide-to-Select

Triggers with `[data-morph-trigger]` or `[data-morph-align]` automatically support touch long-press (`300ms` hold, `10px` slop) -> slide across menu items with `3px` hover hysteresis -> release to activate.

## Fallback & Reduced Motion

- **WebGL unavailable / context lost**: Automatically falls back to a localized 0.5x-resolution Canvas 2D SDF renderer with reusable `ImageData` buffers. Both WebGL and Canvas 2D share the exact same `material(presence)` color interpolation.
- **`prefers-reduced-motion: reduce`**: Skips spring frames and settles immediately.

## Negative Constraints (Protected Contracts)

- **`SM-NEG-001` (Material Continuity)**: Never hardcode the morphing SDF surface to white. `createRenderer()` reads the trigger's `backgroundColor` as `origin` and interpolates premultiplied RGBA to `morphBase` over `smoothstep(0.06, 0.78, presence)` on both open and close.
- **`SM-NEG-002` (Secondary Menu Style Preservation)**: `.surface-morph-submenu` is a sibling portal of `.surface-morph-surface`. All `.morph-item`, `.morph-divider`, icon, chevron, hover, active, and danger rules must target `:is(.surface-morph-surface, .surface-morph-submenu)` so submenu items never fall back to native `<button>` styling.
- **`SM-NEG-003` (Secondary Menu Geometric Alignment)**: `frame()` translates `.submenu-inner` by `(padLeft * t, padTop * t)`. `.submenu-inner` MUST keep `padding: 0` (never add duplicate `7px` padding), and `computeSubmenuGeometry()` must append `layer` before reading `borderLeft`/`borderRight` so `inner.style.width` matches `endW - padLeft - padRight - borderLeft - borderRight`.

See [negative-constraints.md](negative-constraints.md) and [regression-catalog.md](regression-catalog.md).
