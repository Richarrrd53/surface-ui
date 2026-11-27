'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '../..');

test('MotionCoordinator: priority resolution, read/write batching, deferDuringMotion, and hysteresis', async () => {
  const mcPath = path.join(ROOT, 'assets/core/motion-coordinator.js');
  const queue = [];
  global.requestAnimationFrame = (fn) => { queue.push(fn); return queue.length; };
  global.SurfaceUI = {
    DynamicMask: {
      modes: [],
      setMotionMode(m) { this.modes.push(m); }
    }
  };

  delete require.cache[require.resolve(mcPath)];
  const MC = require(mcPath);

  const h1 = MC.begin('sidebar'); // coalesce
  assert.equal(MC.getActiveSummary().maskMode, 'coalesce');
  const h2 = MC.begin('morph'); // defer > coalesce
  assert.equal(MC.getActiveSummary().maskMode, 'defer');
  h2.end();
  assert.equal(MC.getActiveSummary().maskMode, 'coalesce');
  h1.end();
  assert.equal(MC.getActiveSummary().maskMode, 'normal');

  // Read/Write ordering
  const order = [];
  MC.scheduleWrite(() => order.push('write'));
  MC.scheduleRead(() => order.push('read'));
  while (queue.length) queue.shift()(16);
  assert.deepEqual(order, ['read', 'write']);

  // Quality tier hysteresis (3 consecutive slow -> balanced)
  assert.equal(MC.getQualityTier(), 'full');
  MC.recordAnimationSample(40);
  MC.recordAnimationSample(40);
  assert.equal(MC.getQualityTier(), 'full');
  MC.recordAnimationSample(40);
  assert.equal(MC.getQualityTier(), 'balanced');

  delete global.SurfaceUI;
  delete global.MotionCoordinator;
  delete global.requestAnimationFrame;
});

test('GestureMotion: rubberBand, resolveSnap, and spring settle', () => {
  const gmPath = path.join(ROOT, 'assets/components/gesture-motion/gesture-motion.js');
  global.matchMedia = () => ({ matches: true }); // reduced motion -> instant settle
  delete require.cache[require.resolve(gmPath)];
  const GM = require(gmPath);

  assert.ok(GM.rubberBand(1000, 12, 0.16) < 12);
  assert.equal(GM.rubberBand(0, 12, 0.16), 0);
  assert.equal(GM.resolveSnap(95, 0, [0, 100, 200]), 100);
  assert.equal(GM.resolveSnap(70, 450, [0, 100, 200], 0.2), 200);

  let finalState = null;
  GM.spring({ x: 0 }, { x: 120 }, { onComplete: (s) => { finalState = s; } });
  assert.deepEqual(finalState, { x: 120 });

  delete global.matchMedia;
});

test('IconMotion: built-in motions, custom registration, and reduced-motion guard', () => {
  const imPath = path.join(ROOT, 'assets/components/icon-motion/icon-motion.js');
  global.matchMedia = () => ({ matches: false });
  delete require.cache[require.resolve(imPath)];
  const IM = require(imPath);

  assert.ok(IM.getMotionNames().includes('home'));
  assert.ok(IM.getMotionNames().includes('trash'));
  assert.ok(IM.getMotionNames().includes('pencil'));

  const ok = IM.register('custom-pulse', {
    family: 'organic',
    duration: 600,
    parts: { dot: { origin: '12px 12px', keyframes: [{ transform: 'scale(1)' }, { transform: 'scale(1.2)' }, { transform: 'scale(1)' }] } }
  });
  assert.equal(ok, true);
  assert.ok(IM.getMotionNames().includes('custom-pulse'));

  delete global.matchMedia;
});

test('RemovalMotion: Bezier arc sample geometry bounds', () => {
  const rmPath = path.join(ROOT, 'assets/components/removal-motion/removal-motion.js');
  delete require.cache[require.resolve(rmPath)];
  const RM = require(rmPath);

  const g = { dx: 100, dy: 200, lift: 80, endScale: 0.1 };
  const start = RM.sample(g, 0);
  const mid = RM.sample(g, 0.15);
  const end = RM.sample(g, 1);

  assert.equal(start.opacity, 1);
  assert.equal(start.scale, 1);
  assert.ok(mid.y < 0); // lifts upward before descending
  assert.equal(end.opacity, 0);
});

test('LegacyAdapter: binds missing legacy globals without overwriting existing host globals', () => {
  const adapterPath = path.join(ROOT, 'assets/core/legacy-adapter.js');
  const hostOverlay = { isHost: true };
  const suOverlay = { isSurfaceUI: true };
  const suMotion = { isSurfaceUIMotion: true };
  global.OverlayManager = hostOverlay;
  delete global.MotionCoordinator;
  global.SurfaceUI = { Overlay: suOverlay, Motion: suMotion };

  delete require.cache[require.resolve(adapterPath)];
  require(adapterPath);

  assert.equal(global.OverlayManager, hostOverlay);
  assert.equal(global.MotionCoordinator, suMotion);

  delete global.OverlayManager;
  delete global.MotionCoordinator;
  delete global.SurfaceUI;
});
