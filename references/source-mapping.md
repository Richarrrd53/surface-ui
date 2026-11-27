# Source Mapping — StoryboardAI2 to Surface UI (v0.2.0)

Source Repository: `https://github.com/Richarrrd53/storyboardAI2`  
Baseline & Current Commit: `af3ec3120c07330b00793fecfe19c14c25ed1bbc` (checked 2026-11-27; local workspace only has uncommitted primary-button gradient removal from prior request).

| Surface UI Module | StoryboardAI2 Source | Dependencies | v0.2.0 Adjustments | Maturity |
| :--- | :--- | :--- | :--- | :--- |
| `tokens.css` / `tokens.min.css` | `public/css/tokens.css`, `tokens/*.css` | None | `--su-*` namespace, Dark Mode, solid primary button token | Stable |
| `motion.css` | `public/css/tokens/motion.css` | None | Scoped `prefers-reduced-motion` to Surface UI roots/portals | Stable |
| `continuous-corners.css` | `tokens/radius.css`, `continuous-corners.css` | `tokens.css` | Generic `.su-*` selectors + `@supports` fallback | Stable |
| `capsule.css` / `button.css` / `acrylic.css` | `button.css`, `input.css`, `acrylic.css` | `tokens.css` | Solid button hover (no flash), decoupled `.su-surface-*` | Stable |
| `motion-coordinator.js` | `motion-coordinator.js` | Optional `DynamicMask` | `SurfaceUI.Motion` namespace (non-clobbering) | Stable |
| `overlay-manager.js` | `overlay-manager.js` | None | `SurfaceUI.Overlay` namespace (non-clobbering) | Stable |
| `perf-diagnostics.js` | `perf-diagnostics.js` | Optional `Motion`, `Overlay` | `SurfaceUI.PerfDiagnostics` + `sampleFrames()` + `longtask` | Stable |
| `surface-morph.js` | `surface-morph.js`, `option-morph.css` | `Overlay`, `Motion`, optional `IconMotion` | Preserved 3-Blob WebGL SDF & Canvas fallback; added `debug` speed/pause/step/inspect | Stable |
| `icon-motion.js` | `icon-motion.js` | None | 16 icons, `register()`, `bindContainer()`, `SurfaceUI.IconMotion` | Stable |
| `dynamic-mask.js` | `dynamic-mask.js`, `shell.css` | Optional `Motion` | Restored multi-layer `progressive-edge-blur`, `setNavigation`, `--su-header-scroll-progress` | Stable |
| `dialog.js` / `dialog.css` | `dialog-service.js`, `dialog.css`, `sys.js` | `Overlay`, `Motion` | Default blurred + dimmed backdrop (`auto`/`progressive`/`fixed`/`none`), separated blur/dimming layers | Stable |
| `gesture-motion.js` | `app-shell.js` | None | `SurfaceUI.Gesture` (`track`, `rubberBand`, `resolveSnap`, `spring`) | Stable |
| `bottom-navigation.js` | `app-shell.js`, `mobile-nav.css` | `Gesture` | `SurfaceUI.TactileNavigation`, arbitrary item count/width | Stable |
| `selection-controller.js` | `project-selection.js` | None | `SurfaceUI.Selection`, generic selectors | Stable |
| `math-curve-loader.js` | `math-curve-loader.js` | None | Fixed `compact: true` particle count (`78`), added Lissajous | Stable |
| `shared-element.js` | `project-cover-transition.js` | Optional `Motion` | `SurfaceUI.SharedElement` FLIP clone | Stable |
| `content-transition.js` | `navigation-transition.js` | Optional `Motion` | Router-agnostic `ContentTransition` | Stable |
| `removal-motion.js` | `project-trash-motion.js` | None | `SurfaceUI.RemovalMotion` Bezier arc | Stable |
| `toast.js` | `global-toast.js` | None | `SurfaceUI.Toast` queue + variants + undo | Stable |
| `bottom-sheet.js` | `bottom-sheet.css` (CSS only in source) | `Overlay`, `Gesture` | `SurfaceUI.BottomSheet` drag-to-dismiss | Newly implemented |
