# Icon Motion Reference

- **Design Intent**: Part-level semantic SVG micro-interactions powered by Web Animations API (`Element.animate`).
- **Required**: `assets/components/icon-motion/icon-motion.js` (no external dependencies).
- **SVG Structure**: Root `<svg data-im-icon="name">` with animatable parts tagged `data-im-part="partName"`.
- **Built-in Icons**: `home`, `add`, `folder`, `trash`, `flame`, `compass`, `pencil`, `tag`, `copy`, `download`, `profile`, `upgrade`, `settings`, `logout`, `search`, `check`.
- **API**:
  - `SurfaceUI.IconMotion.play(target, motionName?, { speed?, duration? })`
  - `SurfaceUI.IconMotion.reverse(target, duration?)` — snapshots mid-flight `getComputedStyle(part).transform` and animates smoothly back to rest.
  - `SurfaceUI.IconMotion.register(name, { family, duration, parts })`
  - `SurfaceUI.IconMotion.bindContainer(container, { itemSelector?, hoverDelay? })` -> `dispose()`
- **Custom Registration Example**:
```js
SurfaceUI.IconMotion.register('custom-star', {
  family: 'organic',
  duration: 900,
  parts: {
    star: {
      origin: '12px 12px',
      keyframes: [
        { transform: 'rotate(0deg) scale(1)', offset: 0 },
        { transform: 'rotate(24deg) scale(1.16)', offset: 0.45 },
        { transform: 'rotate(0deg) scale(1)', offset: 1 }
      ]
    }
  }
});
```
- **Example**: [icon-motion.html](../assets/examples/icon-motion.html)
- **Maturity**: Stable
