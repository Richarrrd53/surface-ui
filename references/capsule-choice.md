# Capsule Choice & Segmented Control

- **Design Intent**: Exclusive radio and multi-select toggle groups with dynamic-width sliding indicator (`ResizeObserver`-backed).
- **Dependencies**: `tokens.css`, `assets/components/capsule-choice/capsule-choice.css`, `capsule-choice.js`.
- **API**:
  - `SurfaceUI.ChoiceGroup.mount(groupEl, { mode: 'radio'|'checkbox', signal, onChange })` -> `{ unmount() }`
  - `SurfaceUI.ChoiceGroup.sync(groupEl, selectedEl, mode)`
- **Example**: [capsule-choice.html](../assets/examples/capsule-choice.html)
- **Maturity**: Stable
