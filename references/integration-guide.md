# Integration Guide

## 1. Selective Module Adoption

You do not need to adopt the entire Surface UI stack:
- **Dialog only**: `tokens.min.css` + `dialog.css` + `overlay-manager.js` + `motion-coordinator.js` + `dialog.js`.
- **Surface Morph only**: `tokens.min.css` + `surface-morph.css` + `overlay-manager.js` + `motion-coordinator.js` + `surface-morph.js`.
- **Dynamic Mask / Blur Header only**: `tokens.min.css` + `dynamic-mask.css` + `dynamic-mask.js`.

## 2. Framework Adapters (React / Vue)

Wrap `mount()` / `init()` / `open()` inside `useEffect` / `onMounted` and call `destroy()` / `unmount()` / `AbortController.abort()` in the cleanup function. Pass stable DOM refs as `trigger` / `container`.
