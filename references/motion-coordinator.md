# Motion Coordinator Reference

## API

```js
const handle = MotionCoordinator.begin('morph', {
  maskMode: 'defer', // 'normal' | 'coalesce' | 'defer'
  pauseDecor: true,
  timeoutMs: 1200    // Optional failsafe
});
// ... when animation finishes:
handle.end();

// Batch DOM reads before writes in the next animation frame:
MotionCoordinator.scheduleRead(() => { /* measure */ });
MotionCoordinator.scheduleWrite(() => { /* mutate */ });

// Defer non-urgent work until active animations settle:
MotionCoordinator.deferDuringMotion('prefetch-thumbs', () => loadThumbs(), { maxWaitMs: 1200 });
```
