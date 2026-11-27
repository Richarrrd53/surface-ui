# Render Lifecycle & DOM Identity Preservation

Key rules for integrating Surface UI into reactive or SPA apps:
1. Never replace an entire interactive list with `innerHTML` on background SWR/prefetch updates—it destroys active `SurfaceMorph` / `OverlayManager` triggers and resets `scrollTop`.
2. Reconcile rows by stable item ID (`Map<id, node>`).
3. Keep App Shell (`Sidebar`, `BottomNav`) mounted across route transitions; only swap `#page-content` via `ContentTransition`.
4. Pass `AbortController.signal` on route unmount so pending `DialogService`, `SurfaceMorph`, and `SharedElement` sessions cancel cleanly.

- **Example**: [render-lifecycle.html](../assets/examples/render-lifecycle.html)
