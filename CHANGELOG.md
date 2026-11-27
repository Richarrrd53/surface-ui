# Changelog

## v0.2.0 — Fidelity & Reliability Update

### Added
- **Repository & Private Development Readiness**: Added bilingual `README.md` / `README.zh-TW.md`, `THIRD_PARTY_NOTICES.md`, `CONTRIBUTING.md`, `SECURITY.md`, `.gitattributes`, `package.json` (`"private": true`, `"license": "UNLICENSED"`), `.github/` issue/PR templates, CI workflow, `references/release-guide.md`, and `references/pages-guide.md`.
- **Optional Legacy Global Adapter**: Added `assets/core/legacy-adapter.js` so `SurfaceUI.*` remains isolated from host globals by default while supporting opt-in legacy `window.*` bindings without overwriting existing globals.
- **Negative Constraints & Regression Prevention**: Added [references/negative-constraints.md](references/negative-constraints.md) (`CORE-NEG-001`..`006`, `SM-NEG-001`..`003`), [references/regression-catalog.md](references/regression-catalog.md) (`REG-001`..`003`), **Protected Interaction Contracts** in `SKILL.md`, and automated browser regression checks for material continuity, secondary menu computed styles, and multi-width alignment.
- **Unified `window.SurfaceUI` Namespace**: Non-clobbering registration (`SurfaceUI.Dialog`, `SurfaceUI.Overlay`, `SurfaceUI.Motion`, `SurfaceUI.SurfaceMorph`, `SurfaceUI.DynamicMask`, `SurfaceUI.IconMotion`, `SurfaceUI.Gesture`, `SurfaceUI.TactileNavigation`, `SurfaceUI.Selection`, `SurfaceUI.Toast`, `SurfaceUI.BottomSheet`, `SurfaceUI.SharedElement`, `SurfaceUI.PerfDiagnostics`). Preserves existing host globals.
- **Dialog Default Blur & Policy Separation**: Modal dialogs now default to `material: 'blur', blurRadius: 12, opacity: 0.4, blurMotion: 'auto', dimmingMotion: 'progressive'` with separated `.su-modal-blur`, `.su-modal-dimming`, and `.su-modal-panel` layers.
- **Dynamic Mask Multi-Layer Edge Blur**: Restored `progressive-edge-blur` layers, `setNavigation('bottom', ...)`, `--su-header-scroll-progress`, and `pruneDetached()`.
- **Surface Morph Debug Mode**: Added `SurfaceMorph.debug` (`setSpeed`, `pause`, `resume`, `stepFrame`, `inspect`).
- **References & Examples**: Added 20+ granular reference docs and 18+ standalone HTML examples, plus Playground controls for Dialog blur modes, Morph debug, and hidden-loader pausing.

### Fixed
- **Runtime Independence**: Removed `root.*` cross-module fallback lookups across `surface-morph.js`, `dialog.js`, `motion-coordinator.js`, `dynamic-mask.js`, `perf-diagnostics.js`, `bottom-navigation.js`, `bottom-sheet.js`, `content-transition.js`, `menu.js`, `shared-element.js`, and `sidebar.js` so modules communicate strictly via `window.SurfaceUI.*`.
- **Cross-Platform ZIP Packaging**: `scripts/package-skill.js` now outputs to `dist/skill.zip`, enforces POSIX `/` archive paths, and supports `--verify-unpack` to test extracted copies.
- **Cross-Platform Browser Test Runner**: `scripts/run-browser-tests.js` now auto-discovers Chrome/Edge/Chromium across Windows/macOS/Linux, uses ephemeral CDP ports, preserves GPU compositing by default, and validates HTTP/CSS/JS/Console errors.
- **Scoped Reduced Motion**: `motion.css` scopes `prefers-reduced-motion: reduce` to Surface UI containers and portals instead of `*`.
- **Primary Button Hover Flash**: Removed `linear-gradient` -> solid `background` mismatch on `.su-btn-primary` and `.su-dialog__submit`.
