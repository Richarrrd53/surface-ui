# Third-Party Notices & Attribution

This document tracks external reference projects and inspiration sources used during the private development of **Surface UI**.

> **Important Status Notice:** Surface UI is currently a **private** development repository (`"private": true`, `"license": "UNLICENSED"`). Several upstream sources listed below do **not** have verified public redistribution or relicensing clearance. Do **not** publish Surface UI publicly or apply an open-source license until every `Pending verification` entry below is resolved.

---

## 1. StoryboardAI2

- **Source:** https://github.com/Richarrrd53/storyboardAI2
- **Reference Commit:** `af3ec3120c07330b00793fecfe19c14c25ed1bbc` (and subsequent local design-system alignment)
- **Upstream Declared License:** `ISC` (per upstream `package.json`; team project)
- **Scope Used:** Design tokens, Surface Morph WebGL SDF + Canvas 2D fallback architecture, MotionCoordinator priority/hysteresis model, OverlayManager lease pattern, Dialog blur/dimming policy separation, DynamicMask multi-layer edge blur, Tactile Bottom Navigation, Shared Element FLIP transition, Removal Motion Bezier arc, and Icon Motion SVG animations. All modules were refactored into framework-agnostic Vanilla HTML/CSS/JS under the `window.SurfaceUI` namespace.
- **License status:** Pending verification (team/author sign-off required before any public redistribution or relicensing)
- **Public distribution:** Not approved

---

## 2. Math Curve Loaders

- **Source:** https://github.com/Paidax01/math-curve-loaders
- **Upstream Declared License:** None detected (verified via GitHub API: `license: null`; repository root contains `README.md`, `index.html`, `main.js`, `original.css`, `original.html`, `original.js`, `style.css` with no `LICENSE` file)
- **Scope Used:** Mathematical curve loader concepts and parametric SVG/Canvas loading indicator inspiration in `assets/components/loaders/`.
- **License status:** Pending verification (no `LICENSE` file in upstream repository)
- **Public distribution:** Not approved
- **Action Required Before Public Release:** Either obtain explicit written license permission (e.g., MIT) from the upstream author or replace the affected loader implementations with clean-room original math curves.

---

## 3. Runtime Dependencies

Surface UI's core library, components, and examples use **zero** third-party runtime dependencies (Vanilla HTML, CSS, and JavaScript only).

Development/test scripts use Node.js built-in modules (`node:test`, `node:assert`, `http`, `fs`, `path`, `child_process`) and a local Chromium/Chrome/Edge binary via raw WebSocket CDP.
