# Surface UI Architecture

## Layering & Separation of Concerns

1. **Tokens (`assets/core/tokens.css`, `motion.css`)**: Pure CSS custom properties. No layout rules, no element resets.
2. **Core Runtime (`motion-coordinator.js`, `overlay-manager.js`, `perf-diagnostics.js`)**: Zero-dependency coordination singletons. Safe to load in any order; components check for their presence and degrade gracefully when optional.
3. **Foundations (`continuous-corners`, `capsule`, `acrylic`, `button`)**: Pure CSS components. Zero JS required.
4. **Interactive & Motion Modules (`surface-morph`, `dynamic-mask`, `dialog`, `bottom-navigation`, `gesture-motion`, `icon-motion`, `shared-element`, `selection-controller`)**: Self-contained IIFE/UMD modules (`window.*` + `module.exports` for Node/unit testing).

## Dependency Rules

- **No circular dependencies**: Core never imports Components.
- **Idempotent initialization**: All JS modules guard against double-load (`if (root.ModuleName) return;`).
- **Lifecycle cleanup**: Every `mount()`, `init()`, `create()`, or `open()` returns a handle with `destroy()`, `unmount()`, `stop()`, or `close()`, and supports `AbortSignal`.
