#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const REQUIRED_FILES = [
  'SKILL.md',
  'agents/openai.yaml',
  'assets/core/tokens.css',
  'assets/core/tokens.min.css',
  'assets/core/motion.css',
  'assets/core/motion-coordinator.js',
  'assets/core/overlay-manager.js',
  'assets/core/perf-diagnostics.js',
  'assets/components/surface-morph/surface-morph.js',
  'assets/components/surface-morph/surface-morph.css',
  'assets/components/dynamic-mask/dynamic-mask.js',
  'assets/components/dynamic-mask/dynamic-mask.css',
  'assets/components/dialog/dialog.js',
  'assets/components/dialog/dialog.css',
  'assets/components/icon-motion/icon-motion.js',
  'assets/components/gesture-motion/gesture-motion.js',
  'assets/components/bottom-navigation/bottom-navigation.js',
  'assets/components/bottom-navigation/bottom-navigation.css',
  'assets/components/selection-controller/selection-controller.js',
  'assets/components/math-curve-loader/math-curve-loader.js',
  'assets/examples/index.html',
  'references/source-mapping.md',
  'references/architecture.md',
  'references/surface-morph.md',
  'references/performance.md',
  'references/accessibility.md'
];

let missing = 0;
for (const rel of REQUIRED_FILES) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) {
    console.error(`[MISSING] ${rel}`);
    missing++;
  }
}

if (missing > 0) {
  console.error(`Validation failed: ${missing} required file(s) missing.`);
  process.exit(1);
}

console.log(`[OK] All ${REQUIRED_FILES.length} required Surface UI files verified.`);
