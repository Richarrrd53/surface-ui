'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '../..');

function createMockNode(tag = 'div', attrs = {}) {
  const listeners = new Map();
  const classes = new Set();
  const styleMap = new Map();
  const children = [];
  const node = {
    tagName: tag.toUpperCase(),
    dataset: {},
    style: {
      setProperty: (k, v) => styleMap.set(k, v),
      removeProperty: (k) => styleMap.delete(k),
      getPropertyValue: (k) => styleMap.get(k) || '',
      overflow: ''
    },
    classList: {
      add: (...c) => c.forEach((x) => classes.add(x)),
      remove: (...c) => c.forEach((x) => classes.delete(x)),
      toggle: (c, f) => (f === undefined ? (classes.has(c) ? classes.delete(c) : classes.add(c)) : (f ? classes.add(c) : classes.delete(c))),
      contains: (c) => classes.has(c)
    },
    children,
    isConnected: true,
    inert: false,
    tabIndex: 0,
    ...attrs,
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) { listeners.get(type)?.delete(fn); },
    dispatch(type, event = {}) { listeners.get(type)?.forEach((fn) => fn(event)); },
    setAttribute(k, v) { node[k] = v; },
    getAttribute(k) { return node[k] ?? null; },
    contains: (other) => other === node || children.includes(other),
    closest: () => null,
    matches: () => false,
    focus() {},
    querySelectorAll: () => [],
    querySelector: () => null,
    getClientRects: () => [{}],
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 40, right: 100, bottom: 40 })
  };
  return node;
}

test('OverlayManager: modal stack inert + focus restore + popover dismissal on modal open', () => {
  const omPath = path.join(ROOT, 'assets/core/overlay-manager.js');
  const appRoot = createMockNode('main');
  const overlay1 = createMockNode('div');
  const panel1 = createMockNode('section');
  const trigger = createMockNode('button');
  const popPanel = createMockNode('div');

  global.document = {
    body: {
      children: [appRoot, overlay1],
      style: { overflow: '' },
      addEventListener() {},
      removeEventListener() {}
    },
    activeElement: trigger,
    addEventListener() {},
    removeEventListener() {},
    querySelector: () => appRoot
  };
  global.MutationObserver = class { observe() {} disconnect() {} };
  global.innerWidth = 1280;

  delete require.cache[require.resolve(omPath)];
  const OM = require(omPath);

  let dismissedReason = null;
  const popLease = OM.acquirePopover({
    panel: popPanel,
    trigger,
    onDismiss: (r) => { dismissedReason = r; }
  });

  const modalLease = OM.acquire({ overlay: overlay1, panel: panel1, returnFocus: trigger });
  assert.equal(dismissedReason, 'modal');
  assert.equal(OM.isModalActive(), true);
  assert.equal(appRoot.inert, true);
  assert.equal(overlay1.inert, false);

  modalLease.release();
  assert.equal(OM.isModalActive(), false);
  assert.equal(appRoot.inert, false);
  popLease.release();
});

test('SelectionController: ID-based selection, range select, syncItems, and clear', () => {
  const scPath = path.join(ROOT, 'assets/components/selection-controller/selection-controller.js');
  const container = createMockNode('div');
  global.document = {
    addEventListener() {},
    removeEventListener() {}
  };

  delete require.cache[require.resolve(scPath)];
  const SC = require(scPath);

  let lastState = null;
  const ctrl = SC.create({
    container,
    getOrderedIds: () => ['a', 'b', 'c', 'd'],
    onChange: (st) => { lastState = st; }
  });

  ctrl.select('a');
  ctrl.selectRange('c');
  assert.deepEqual(ctrl.getSelectedIds(), ['a', 'b', 'c']);
  assert.equal(lastState.count, 3);

  ctrl.syncItems(['a', 'c', 'd']);
  assert.deepEqual(ctrl.getSelectedIds(), ['a', 'c']);

  ctrl.clear();
  assert.equal(ctrl.isActive(), false);
  assert.equal(ctrl.getCount(), 0);
  ctrl.destroy();
});

test('Namespace isolation: SurfaceUI.Overlay does not overwrite pre-existing host OverlayManager', () => {
  const omPath = path.join(ROOT, 'assets/core/overlay-manager.js');
  const hostOverlay = { isHostOriginal: true };
  global.OverlayManager = hostOverlay;
  delete global.SurfaceUI;
  delete require.cache[require.resolve(omPath)];
  require(omPath);
  assert.equal(global.OverlayManager, hostOverlay);
  assert.equal(global.SurfaceUI.Overlay.isModalActive(), false);
  delete global.OverlayManager;
  delete global.SurfaceUI;
});
