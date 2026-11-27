# Acrylic & Surface Material System

- **Design Intent**: Decouples surface material (Solid, Elevated, Translucent, Acrylic, Scrim) from component motion/layout.
- **Required**: `tokens.css`, `assets/components/acrylic/acrylic.css`.
- **Classes**: `.su-surface-solid`, `.su-surface-elevated`, `.su-surface-translucent`, `.su-surface-acrylic`, `.su-surface-floating`, `.su-scrim`.
- **Performance & Fallbacks**: Never stack multiple `backdrop-filter` layers over animating regions. Automatically degrades to `--su-surface-floating-opaque-bg` when `backdrop-filter` is unsupported, `prefers-reduced-transparency: reduce` is active, or `[data-opaque-surfaces]` is set on `:root`.
- **Example**: [foundations.html](../assets/examples/foundations.html)
- **Maturity**: Stable
