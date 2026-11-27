# Browser Compatibility & Progressive Fallbacks

- **`backdrop-filter`**: Supported in modern Chromium, Safari, and Firefox; falls back to `--su-surface-floating-opaque-bg` via `@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))` and `@media (prefers-reduced-transparency: reduce)`.
- **`corner-shape: squircle`**: Experimental CSS property; guarded by `@supports (corner-shape: squircle)` and falls back to `--su-radius-continuous-*` `border-radius`.
- **WebGL SDF (`SurfaceMorph`)**: Automatically falls back to localized 0.5x Canvas 2D SDF renderer when WebGL is unavailable or context is lost.
- **`performance.memory` (`PerfDiagnostics`)**: Chromium-only; returns `{ available: false }` in other engines without fabricating numbers.
