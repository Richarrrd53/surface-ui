# Dynamic Mask & Blur Header Reference (v0.2.0)

## Standalone Usage

```js
const mask = SurfaceUI.DynamicMask.attach(scrollContainer, {
  maskSize: 36,
  direction: 'vertical',    // 'vertical' | 'horizontal'
  header: '#my-header',     // Optional Blur Header element/selector
  edgeBlur: 'auto',         // 'auto' | 'progressive' | 'lightweight' | 'none'
  keepMaskOnFocus: false
});
```

## Blur Header & Progressive Edge Blur

- At `scrollTop === 0`, `.su-blur-header` stays flat (`--su-header-scroll-progress: 0`) with zero premature blur or capsule shell.
- On scroll, `--su-header-scroll-progress` updates continuously (`0..1`), `.is-content-scrolled` triggers capsule transformation (`scale: 0.96`, `border-radius: 999px`) and smooth subtitle collapse (`--header-sub-height`).
- **Progressive Blur Distinction**:
  - `edgeBlur: 'progressive'` (and `'auto'` on `full` quality tier) renders 3 masked `backdrop-filter` steps (`1.5px`, `4px`, `8px`) plus an unmasked tint gradient (`.progressive-edge-blur--tint`). This is a stepped multi-layer approximation, not a per-pixel spatially varying shader blur.
  - `edgeBlur: 'lightweight'` renders only the single tint gradient without `backdrop-filter`.
- **Bottom Navigation Integration**: Call `SurfaceUI.DynamicMask.setNavigation('bottom', { enabled: true, progress: 1, extent: 152 })`.
