# Floating Tactile Navigation

- **Design Intent**: Mobile floating capsule navigation with dynamic-width active indicator, clip-path focus track, rubber-band drag, spring snap, and optional raised center action button.
- **Dependencies**: `tokens.css`, `gesture-motion.js`, `bottom-navigation.css`, `bottom-navigation.js`.
- **API**: `const nav = SurfaceUI.TactileNavigation.mount(navEl, { itemSelector?, onSelect })` -> `{ setActive(idOrEl, animate), destroy() }`.
- **Example**: [bottom-navigation.html](../assets/examples/bottom-navigation.html)
- **Maturity**: Stable
