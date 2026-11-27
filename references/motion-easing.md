# Motion Easing Library

All 9 curves in `assets/core/motion.css`:
- `--su-motion-ease-standard`: `cubic-bezier(0.4, 0, 0.2, 1)` (general state transitions)
- `--su-motion-ease-decelerate`: `cubic-bezier(0.16, 1, 0.3, 1)` (entrances, morphs)
- `--su-motion-ease-accelerate`: `cubic-bezier(0.4, 0, 1, 1)` (quick exits)
- `--su-motion-ease-spring`: `cubic-bezier(0.33, 1.53, 0.69, 0.99)` (dialog enter, tactile snap)
- `--su-motion-ease-anticipate`: `cubic-bezier(0.31, 0.01, 0.66, -0.59)` (dialog exit)
- `--su-motion-ease-jelly`: `cubic-bezier(0.34, 1.56, 0.64, 1)` (jelly release)
- `--su-motion-ease-smooth`: `cubic-bezier(0.22, 1, 0.36, 1)` (mechanical icons, FLIP)
- `--su-motion-ease-snappy`: `cubic-bezier(0.25, 1, 0.5, 1)` (directional icons)
- `--su-motion-ease-bounce`: `cubic-bezier(0.33, 1.17, 0.69, 0.99)` (subtle pop)

Never unify all components onto a single curve; preserve per-component curves.
