# Surface UI

**Interfaces in motion.**

[繁體中文](README.zh-TW.md)

A modular native web design and motion system for AI coding agents, focused on fluid interactions, visual continuity, accessibility, and performance-conscious implementation.

> **Repository Status:** Private development repository (`"private": true`, `"license": "UNLICENSED"`). Not yet licensed for public distribution. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for upstream attribution and verification status.

---

## What Surface UI Is

Surface UI is built to serve seven complementary roles:

1. **Agent Skill** — `SKILL.md` + `references/` + `scripts/package-skill.js` packaged for Coding Agents (`dist/skill.zip`).
2. **Reusable Web Components** — Zero-dependency Vanilla HTML/CSS/JS modules under `assets/components/`.
3. **UI Design System** — Semantic design tokens, typography, elevation, and surfaces under `assets/tokens/`.
4. **Motion Library** — `MotionCoordinator`, WebGL SDF + Canvas 2D `SurfaceMorph`, `GestureMotion` springs, `IconMotion`, and `RemovalMotion`.
5. **Interaction System** — `OverlayManager` modal/popover leases, `DialogService` blur/dimming policy separation, `BottomSheet`, `MenuSystem`, and `TactileNavigation`.
6. **Component Playground** — Interactive local preview and debugging environment in `assets/examples/`.
7. **Implementation & Regression Prevention Guide** — Negative constraints (`CORE-NEG-001`..`006`, `SM-NEG-001`..`003`) and automated browser regression checks.

---

## Quick Start

### 1. Preview Locally

Serve the repository over HTTP (required for ES/script loading and WebGL shaders) and open the playground:

```bash
npx serve .
# or with Python:
python -m http.server 8080
```

Then open:

- `http://localhost:8080/assets/examples/index.html` — Component Playground
- `http://localhost:8080/assets/examples/surface-morph.html` — Surface Morph & Secondary Menu
- `http://localhost:8080/assets/examples/dialog.html` — Modal Dialog Blur & Dimming Modes

### 2. Integrate via `window.SurfaceUI`

Load tokens, core CSS, and the modules you need. Every module registers under `window.SurfaceUI` without clobbering existing host globals:

```html
<link rel="stylesheet" href="assets/tokens/tokens.css">
<link rel="stylesheet" href="assets/core/motion.css">
<link rel="stylesheet" href="assets/components/dialog/dialog.css">

<script src="assets/core/motion-coordinator.js"></script>
<script src="assets/core/overlay-manager.js"></script>
<script src="assets/components/dialog/dialog.js"></script>
<script>
  window.SurfaceUI.Dialog.open({
    title: 'Confirm Action',
    content: 'Proceed with workspace update?'
  });
</script>
```

If migrating a codebase that expects legacy top-level globals (`window.DialogService`, `window.OverlayManager`, `window.SurfaceMorph`, etc.), optionally load `assets/core/legacy-adapter.js` after the Surface UI scripts. It only binds names that are currently `undefined` on `window`.

### 3. Use as an Agent Skill

Package a verified skill archive to `dist/skill.zip`:

```bash
node scripts/package-skill.js --verify-unpack
```

---

## Repository Structure

```text
surface-ui/
├── SKILL.md                    # Agent Skill entry point & Protected Interaction Contracts
├── THIRD_PARTY_NOTICES.md      # Upstream sources & license verification status
├── assets/
│   ├── tokens/                 # CSS custom properties (colors, motion, elevation, radii)
│   ├── core/                   # motion-coordinator, overlay-manager, perf-diagnostics, legacy-adapter
│   ├── components/             # 14+ standalone Vanilla CSS/JS components
│   └── examples/               # 18+ standalone HTML demos & interactive Playground
├── references/                 # Architecture guides, negative constraints, regression & release docs
├── scripts/                    # validate-components.js, run-browser-tests.js, package-skill.js
├── tests/                      # Unit & integration tests (node:test)
└── .github/                    # Issue templates, PR template, CI workflow
```

---

## Protected Interaction Contracts

Surface UI enforces explicit negative constraints in [SKILL.md](SKILL.md) and [references/negative-constraints.md](references/negative-constraints.md) to prevent regressions:

- **`SM-NEG-001` (Material Continuity):** `SurfaceMorph` must inherit the trigger's actual computed background/material and interpolate smoothly—never flashing fixed white.
- **`SM-NEG-002` (Secondary Menu Styling):** Submenu items inside a morphed surface must retain `.su-morph-action` / `.su-menu-item` styling, never degrading to unstyled browser buttons.
- **`SM-NEG-003` (Secondary Menu Alignment):** Submenus must align symmetrically within the morphed panel without rightward drift.
- **`CORE-NEG-001`..`006`:** Scoped `prefers-reduced-motion`, modal blur/dimming policy separation, `OverlayManager` focus/inert/Escape restoration, `DynamicMask` detached-node pruning, and runtime namespace isolation.

---

## Validation & Testing

```bash
# Component & asset structure check
node scripts/validate-components.js

# Unit & integration tests
node --test tests/unit/*.test.js tests/integration/*.test.js

# Headless Chromium CDP browser & regression suite
node scripts/run-browser-tests.js

# Package skill to dist/skill.zip and verify unpacked copy
node scripts/package-skill.js --verify-unpack
```

---

## AI-Assisted Development

Surface UI is developed using an AI-assisted workflow where AI coding agents collaborate on modularization, documentation, and test generation under human architectural direction, source-mapping audits, and automated browser/unit verification.
