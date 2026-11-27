# Design Tokens Reference

## Token Hierarchy

1. **Primitive (`--su-blue-*`, `--su-slate-*`)**: Raw color scales.
2. **Semantic (`--su-text-primary`, `--su-bg-canvas`, `--su-surface-elevated`)**: Role-based tokens that switch under `[data-theme="dark"]`.
3. **Component (`--su-btn-primary-bg`, `--su-dialog-backdrop-bg`, `--su-nav-height`)**: Local overrides for specific UI surfaces.

## Customizing for an Existing Brand

Include `tokens.css` (or `tokens.min.css`), then override only the semantic tokens you want to match your brand:

```css
:root {
  --su-action-primary: #7c3aed;
  --su-action-primary-hover: #6d28d9;
  --su-border-selected: #7c3aed;
  --su-surface-selected: rgba(124, 58, 237, 0.1);
}
```
