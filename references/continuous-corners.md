# Continuous Corners (Squircle)

- **Design Intent**: Smooth superellipse curvature (`corner-shape: squircle`) on rectangular containers without forcing pills, circles, or active morph shells into squircles.
- **Required**: `tokens.css`, `assets/components/continuous-corners/continuous-corners.css`.
- **Classes**: `.su-card`, `.su-panel`, `.su-dialog`, `.su-drawer`, `.su-menu`, `.su-input`, `.su-floating-surface`, `.su-media-frame`, `[data-su-squircle]`.
- **Exclusions**: `.su-pill`, `.su-circle`, `.su-morph-shell`, `.surface-morph-surface`.
- **Fallback**: `@supports (corner-shape: squircle)` falls back to `--su-radius-continuous-*` standard `border-radius`.
- **Example**: [foundations.html](../assets/examples/foundations.html)
- **Maturity**: Stable
