# Contributing to Surface UI

Surface UI is currently maintained as a **private** repository. These guidelines apply to all changes—whether authored manually or with AI coding agents.

## Core Principles

1. **Zero Runtime Dependencies:** Core modules and components must remain Vanilla HTML, CSS, and JavaScript. Do not introduce React, Vue, TypeScript build steps, or bundler-only syntax into `assets/`.
2. **Namespace Isolation:** Register public APIs on `window.SurfaceUI` (`const su = root.SurfaceUI = root.SurfaceUI || {};`). Internal cross-module calls must read from `su.*`, never falling back to host globals like `window.OverlayManager`. Legacy global bindings belong solely in `assets/core/legacy-adapter.js` (and must never overwrite existing host globals).
3. **Respect Protected Interaction Contracts:** Never violate `SM-NEG-001`..`003` or `CORE-NEG-001`..`006` documented in [SKILL.md](SKILL.md) and [references/negative-constraints.md](references/negative-constraints.md).
4. **Clean-Room & Attribution Discipline:** Never copy unverified third-party code without recording its source and license status in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Required Verification Before Merging

Run the full local suite after any code, token, or documentation change:

```bash
node scripts/validate-components.js
node --test tests/unit/*.test.js tests/integration/*.test.js
node scripts/run-browser-tests.js
node scripts/package-skill.js --verify-unpack
```

If Skill Creator validation is available in your environment:

```bash
python "<skill-creator>/scripts/quick_validate.py" .
```
