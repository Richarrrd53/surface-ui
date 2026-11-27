# Surface UI — Regression Catalog

Tracked defects, verified root causes, and automated regression checks.

## REG-001 (`SM-NEG-001`): Surface Morph Hardcoded White During Morph

- **Module**: `assets/components/surface-morph/surface-morph.js`
- **Problem**: Morphing from a colored or dark trigger (e.g., `.su-btn-primary` blue) rendered the SDF liquid blob as solid white from `p = 0` when `transparentTrigger` was false.
- **Reproduction**: Open `SurfaceMorph` from a colored `.su-btn-primary` button and inspect intermediate frames (`p = 0.05..0.5`).
- **Root Cause**: `createRenderer()` set `origin = s.opts.transparentTrigger ? readColor(s.trigger, ...) : morphBase` and `material()` short-circuited `if (!s.opts.transparentTrigger) return morphBase;`.
- **Correct Behavior**: Read `triggerBg = readColor(s.trigger, morphBase)` and interpolate premultiplied RGBA from `origin` to `morphBase` over `smoothstep(0.06, 0.78, presence)` in both WebGL and Canvas 2D fallback, reversing naturally on close.
- **Implementation Reference**: `assets/components/surface-morph/surface-morph.js` (`createRenderer` -> `material`)
- **Regression Test**: `scripts/run-browser-tests.js` (Material Continuity check via `SurfaceMorph.debug.inspect().materialColor`)
- **Verification Status**: Verified Passing (Headless Chrome CDP)

## REG-002 (`SM-NEG-002`): Secondary Menu Items Falling Back to Native Button Styling

- **Module**: `assets/components/surface-morph/surface-morph.css`
- **Problem**: Level-2 submenu items inside `.surface-morph-submenu` rendered as unstyled browser default buttons.
- **Reproduction**: Open `SurfaceMorph`, click a row that calls `openSubmenu()`, and inspect `.surface-morph-submenu .morph-item`.
- **Root Cause**: Item rules (`.morph-item`, `.morph-divider`, `.morph-item-icon`, `.morph-item-chevron`, hover/active/danger states) were scoped solely to `.surface-morph-surface`, while `openSubmenu()` mounts `.surface-morph-submenu` as a sibling portal inside `.surface-morph-overlay`.
- **Correct Behavior**: Share item/divider/state selectors across `:is(.surface-morph-surface, .surface-morph-submenu)`.
- **Implementation Reference**: `assets/components/surface-morph/surface-morph.css`
- **Regression Test**: `scripts/run-browser-tests.js` (Secondary Menu Style check: `borderRadius === '999px'`, `minHeight >= 44px`, `backgroundColor === 'rgba(0, 0, 0, 0)'`)
- **Verification Status**: Verified Passing (Headless Chrome CDP)

## REG-003 (`SM-NEG-003`): Secondary Menu Items Shifted Right

- **Module**: `assets/components/surface-morph/surface-morph.css`, `surface-morph.js`, `assets/examples/*`
- **Problem**: Level-2 submenu buttons were shifted right (~7px extra) and clipped/asymmetric on the right edge compared to StoryboardAI2.
- **Reproduction**: Open level-2 submenu and compare `itemRect.left - subRect.left` vs `subRect.right - itemRect.right`.
- **Root Cause**: (1) `frame()` translates `.submenu-inner` by `translate3d(padLeft * t, padTop * t, 0)` (`7px`), while examples also applied `padding: 7px` on `.submenu-inner` (double `14px` left offset, matching StoryboardAI2's `.export-submorph-inner { padding: 0; }` contract). (2) `computeSubmenuGeometry()` read `getComputedStyle(layer)` before `layer` was appended to DOM, missing the `1px` left/right border in `inner.style.width`.
- **Correct Behavior**: `.surface-morph-submenu .submenu-inner` enforces `padding: 0; box-sizing: border-box;`, and `computeSubmenuGeometry()` appends `layer` before reading `borderLeft`/`borderRight`.
- **Implementation Reference**: `assets/components/surface-morph/surface-morph.css`, `assets/components/surface-morph/surface-morph.js`
- **Regression Test**: `scripts/run-browser-tests.js` (Secondary Menu Alignment check across multiple menu widths: `Math.abs(leftGap - rightGap) <= 1.5`)
- **Verification Status**: Verified Passing (Headless Chrome CDP)
