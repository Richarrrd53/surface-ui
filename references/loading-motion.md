# Loading Motion (Math Curve Loader & Skeleton)

- **Design Intent**: Rose Curve (`r = a cos(kθ)`) and Lissajous Curve SVG particle-trail loaders with IntersectionObserver, `visibilitychange`, and `prefers-reduced-motion` static fallback.
- **Dependencies**: `math-curve-loader.css`, `math-curve-loader.js`.
- **API**: `const h = MathCurveLoader.init({ container?, root?, curve: 'rose'|'lissajous', compact: false, particleCount?, durationMs?, strokeWidth?, signal? })` -> `{ stop() }`.
- **Example**: [math-curve-loader.html](../assets/examples/math-curve-loader.html)
- **Maturity**: Stable
