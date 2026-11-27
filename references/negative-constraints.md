# Surface UI — Negative Constraints

Mandatory design contracts for any Agent modifying, porting, or extending Surface UI. Violations reintroduce regressions already solved in StoryboardAI2 and Surface UI v0.2.0.

## Core Negative Constraints

- **`CORE-NEG-001` — No Material Discontinuity**: Shared-surface, morph, or transition animations must not arbitrarily replace a source element's color, alpha, border-radius, or surface material.
- **`CORE-NEG-002` — No Style Degradation**: Dynamically created, cloned, reparented, or portal-mounted components must retain their Design System classes, tokens, and interaction states.
- **`CORE-NEG-003` — No Hardcoded Geometric Compensation**: Never use fixed `left`, `right`, `margin-left`, or `translateX` offsets to mask layout or coordinate-space bugs.
- **`CORE-NEG-004` — No Motion Degradation via Simplification**: Generalization or performance work must not strip signature animation phases (e.g., 3-blob SDF, spring physics, independent scrim) without documenting rationale and benchmarks.
- **`CORE-NEG-005` — No Demo-Only Fixes**: Shared component bugs must be fixed in the shared runtime/CSS (`assets/core/*`, `assets/components/*`), never patched exclusively in `assets/examples/*`.
- **`CORE-NEG-006` — No Final-Frame-Only Validation**: Animated components must be verified across intermediate frames, reversal, cancellation, interruption, and rapid re-triggering.

## Module Constraint Index

| Constraint ID | Module | Summary | Reference |
| :--- | :--- | :--- | :--- |
| `SM-NEG-001` | Surface Morph | Material continuity from source trigger color to target surface (WebGL & Canvas 2D) | [surface-morph.md](surface-morph.md) |
| `SM-NEG-002` | Secondary Menu | Preserve capsule `.morph-item` styling inside `.surface-morph-submenu` portals | [surface-morph.md](surface-morph.md), [menu-system.md](menu-system.md) |
| `SM-NEG-003` | Secondary Menu | Symmetric content alignment; no double-padding with `.submenu-inner` transform | [surface-morph.md](surface-morph.md), [menu-system.md](menu-system.md) |

## Exceptions

Only permitted when explicitly requested by the user (e.g., `backdrop.material: 'none'` for low-end devices, or `prefers-reduced-motion: reduce`).
