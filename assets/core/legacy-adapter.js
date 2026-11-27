/**
 * Surface UI — Optional Legacy Global Adapter
 * Binds SurfaceUI.* modules to legacy window.* names for projects migrating
 * from StoryboardAI2 or Surface UI v0.1. Never overwrites existing host globals.
 */
(function (root) {
  'use strict';
  const su = root.SurfaceUI;
  if (!su) return;

  const MAP = {
    Motion: 'MotionCoordinator',
    Overlay: 'OverlayManager',
    PerfDiagnostics: 'PerfDiagnostics',
    SurfaceMorph: 'SurfaceMorph',
    Dialog: 'DialogService',
    DynamicMask: 'DynamicMaskSystem',
    IconMotion: 'IconMotion',
    Gesture: 'GestureMotion',
    TactileNavigation: 'TactileNavigation',
    Selection: 'SelectionController',
    Toast: 'ToastSystem',
    BottomSheet: 'BottomSheet',
    SharedElement: 'SharedElementTransition',
    ContentTransition: 'ContentTransition',
    RemovalMotion: 'RemovalMotion',
    Menu: 'MenuSystem',
    ChoiceGroup: 'ChoiceGroup',
    Sidebar: 'AdaptiveSidebar'
  };

  function install() {
    for (const [suKey, legacyName] of Object.entries(MAP)) {
      if (su[suKey] && root[legacyName] === undefined) {
        root[legacyName] = su[suKey];
      }
    }
  }

  install();
  su.LegacyAdapter = { install, MAP };
})(typeof window !== 'undefined' ? window : globalThis);
