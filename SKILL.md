---
name: surface-ui
description: Design and implement modular, expressive, accessible, and performance-conscious web interfaces using reusable native HTML, CSS, JavaScript, fluid surface morphing, dynamic masks, progressive blur headers, capsule components, tactile navigation, SVG micro-interactions, dialog systems, and coordinated UI motion. Use when creating or refining web UI, design systems, menus, overlays, responsive navigation, interaction prototypes, shared element transitions, or animation performance, especially when the user requests Surface UI or its individual modules.
---

# Surface UI (v0.2.0)

**Design System + Motion Library + Interaction System + Implementation Guide** extracted from StoryboardAI2 (`af3ec3120c07330b00793fecfe19c14c25ed1bbc`) into framework-agnostic, bundler-free native Web modules.

## Core Principles

1. **Preserve Host Identity & Namespace Isolation**: Access modules via `window.SurfaceUI.*` (`SurfaceUI.Dialog`, `SurfaceUI.SurfaceMorph`, `SurfaceUI.Overlay`, `SurfaceUI.Motion`, etc.). Legacy globals are only bound when not already defined by the host project. CSS uses `.su-*`, `--su-*`, and `[data-surface-ui]` scoping.
2. **Native Web First**: Vanilla HTML, CSS Custom Properties, Web Animations API (WAAPI), WebGL SDF + Canvas 2D fallback, Pointer Events, CSS Mask, and Scoped Observers.
3. **Default Modal Blur Policy**: Modal dialogs default to blurred + dimmed backdrops (`blurRadius: 12`, `opacity: 0.4`, `blurMotion: 'auto'`) with independent scrim and panel layers. Essential mode may use `fixed` blur for lower GPU cost, but never removes blur by default.
4. **Zero Idle Cost**: No idle `requestAnimationFrame` loops. All motion and mask updates are event-driven, batched (Read -> Compute -> Write), and coordinated via `SurfaceUI.Motion`.

## Adoption Modes

- **Essential**: `tokens.min.css`, `continuous-corners`, `capsule`, `button`, `menu`, `dialog` (`blurMotion: 'fixed'`), `overlay-manager.js`.
- **Balanced** (default for full-site requests): Essential + `tokens.css`, `motion.css`, `acrylic`, `surface-morph`, `icon-motion`, `bottom-navigation`, `content-transition`, `toast`.
- **Expressive**: Balanced + `gesture-motion`, `shared-element`, `dynamic-mask` (progressive edge blur + blur header), `math-curve-loader`, `selection-controller`, `removal-motion`.

> **Scope Rule**: If the user requests a single module (e.g., "add Surface Morph" or "fix dialog performance"), integrate only that module and its required dependencies—never redesign unrelated layout, colors, or navigation.

## Protected Interaction Contracts

Mandatory rules when modifying or extending Surface UI (see [references/negative-constraints.md](references/negative-constraints.md) and [references/regression-catalog.md](references/regression-catalog.md)):

- Never replace a source surface with a hardcoded white or unrelated material during a morph transition (`SM-NEG-001`).
- Preserve source-to-target material continuity throughout opening, closing, interruption, and reversal.
- Never allow nested menu items to fall back to native browser button styling (`SM-NEG-002`).
- Preserve menu component styling, theme tokens, and interaction states across portals, cloning, and dynamic rendering.
- Never correct geometry or alignment errors using arbitrary fixed offsets (`SM-NEG-003`).
- Preserve consistent content alignment between primary and secondary menus.
- Never fix a shared component defect exclusively inside a demo or playground (`CORE-NEG-005`).
- Validate intermediate animation states, not only the final rendered appearance (`CORE-NEG-006`).
- Read the relevant negative constraints and regression records before modifying protected interaction modules.

## Agent Workflow

1. **Audit Target**: Inspect existing tokens, Z-index scale, globals, and routing/rendering model.
2. **Select Modules**: Choose Essential, Balanced, Expressive, or specific requested modules.
3. **Load Relevant References**: Read only the `references/*.md` files needed for the selected modules.
4. **Reuse & Adapt Assets**: Copy or link `assets/core/*` and `assets/components/*`, overriding `--su-*` tokens to match the host brand.
5. **Verify**: Run `validate-components.js`, unit/integration tests, and `run-browser-tests.js` (375px–1920px, reduced-motion, host isolation).

## Dependency Graph

- `tokens.css` -> `continuous-corners`, `capsule`, `acrylic`, `button`, `dialog`, `bottom-navigation`, `sidebar`
- `overlay-manager.js` -> `menu`, `surface-morph`, `dialog`, `bottom-sheet`
- `motion-coordinator.js` -> `surface-morph`, `dialog`, `dynamic-mask`, `content-transition`, `shared-element`
- `gesture-motion.js` -> `bottom-navigation`, `bottom-sheet`
- `icon-motion.js` -> optional enhancement for `surface-morph`, `sidebar`, `menu`

## Reference Index

- Architecture & Mapping: [references/architecture.md](references/architecture.md), [references/source-mapping.md](references/source-mapping.md), [references/browser-compatibility.md](references/browser-compatibility.md), [references/negative-constraints.md](references/negative-constraints.md), [references/regression-catalog.md](references/regression-catalog.md)
- Foundations: [references/design-tokens.md](references/design-tokens.md), [references/continuous-corners.md](references/continuous-corners.md), [references/capsule-components.md](references/capsule-components.md), [references/acrylic-surface.md](references/acrylic-surface.md), [references/button-system.md](references/button-system.md)
- Components & Interactions: [references/menu-system.md](references/menu-system.md), [references/capsule-choice.md](references/capsule-choice.md), [references/dialog-system.md](references/dialog-system.md), [references/bottom-sheet.md](references/bottom-sheet.md), [references/floating-navigation.md](references/floating-navigation.md), [references/adaptive-shell.md](references/adaptive-shell.md), [references/multi-selection.md](references/multi-selection.md), [references/toast-system.md](references/toast-system.md)
- Motion: [references/surface-morph.md](references/surface-morph.md), [references/dynamic-mask.md](references/dynamic-mask.md), [references/icon-motion.md](references/icon-motion.md), [references/gesture-motion.md](references/gesture-motion.md), [references/shared-element.md](references/shared-element.md), [references/content-transition.md](references/content-transition.md), [references/loading-motion.md](references/loading-motion.md), [references/removal-motion.md](references/removal-motion.md), [references/motion-easing.md](references/motion-easing.md)
- Lifecycle & Integration: [references/motion-coordinator.md](references/motion-coordinator.md), [references/overlay-manager.md](references/overlay-manager.md), [references/render-lifecycle.md](references/render-lifecycle.md), [references/performance.md](references/performance.md), [references/accessibility.md](references/accessibility.md), [references/integration-guide.md](references/integration-guide.md), [references/migration-guide.md](references/migration-guide.md)

## Interactive Playground & Examples

- Component Playground: [assets/examples/index.html](assets/examples/index.html)
- Standalone Examples: [foundations.html](assets/examples/foundations.html), [surface-morph.html](assets/examples/surface-morph.html), [dialog.html](assets/examples/dialog.html), [blur-header.html](assets/examples/blur-header.html), [dynamic-mask.html](assets/examples/dynamic-mask.html), [icon-motion.html](assets/examples/icon-motion.html), [bottom-navigation.html](assets/examples/bottom-navigation.html), [gesture-motion.html](assets/examples/gesture-motion.html), [shared-element.html](assets/examples/shared-element.html), [multi-selection.html](assets/examples/multi-selection.html), [bottom-sheet.html](assets/examples/bottom-sheet.html), [toast.html](assets/examples/toast.html), [math-curve-loader.html](assets/examples/math-curve-loader.html), [menu.html](assets/examples/menu.html), [capsule-choice.html](assets/examples/capsule-choice.html), [render-lifecycle.html](assets/examples/render-lifecycle.html), [complete-app-shell.html](assets/examples/complete-app-shell.html)

## Validation & Packaging

- Component Check: `node scripts/validate-components.js`
- Unit & Integration Tests: `node --test tests/unit/*.test.js tests/integration/*.test.js`
- Browser & Portability Tests: `node scripts/run-browser-tests.js`
- Package & Verify Unpack: `node scripts/package-skill.js --verify-unpack`
