#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT_ZIP = path.join(ROOT, 'dist', 'skill.zip');
const INCLUDE_TOP = ['SKILL.md', 'CHANGELOG.md', 'THIRD_PARTY_NOTICES.md', 'agents', 'references', 'assets', 'scripts', 'tests'];
const EXCLUDE_DIRS = new Set(['node_modules', '.git', '.github', 'dist', '.cache', 'tmp', '__pycache__']);

fs.mkdirSync(path.dirname(OUT_ZIP), { recursive: true });
if (fs.existsSync(OUT_ZIP)) fs.unlinkSync(OUT_ZIP);

const pyScript = `
import os, sys, zipfile

root = sys.argv[1]
out_zip = sys.argv[2]
include = sys.argv[3:]
exclude_dirs = {'node_modules', '.git', '.github', 'dist', '.cache', 'tmp', '__pycache__'}

count = 0
with zipfile.ZipFile(out_zip, 'w', compression=zipfile.ZIP_DEFLATED) as zf:
    for item in include:
        full = os.path.join(root, item)
        if not os.path.exists(full):
            continue
        if os.path.isfile(full):
            arc = item.replace('\\\\', '/')
            zf.write(full, arc)
            count += 1
        else:
            for dirpath, dirnames, filenames in os.walk(full):
                dirnames[:] = [d for d in dirnames if d not in exclude_dirs]
                for fn in sorted(filenames):
                    if fn.endswith('.log') or fn == '.DS_Store':
                        continue
                    fp = os.path.join(dirpath, fn)
                    rel = os.path.relpath(fp, root).replace('\\\\', '/')
                    if rel.startswith('..') or os.path.isabs(rel):
                        raise ValueError(f'Invalid archive path: {rel}')
                    zf.write(fp, rel)
                    count += 1

with zipfile.ZipFile(out_zip, 'r') as zf:
    bad = [n for n in zf.namelist() if '\\\\' in n or n.startswith('/') or '..' in n.split('/')]
    if bad:
        raise ValueError(f'Invalid zip entries: {bad[:5]}')
print(f'[OK] Packaged {out_zip} ({count} files, {os.path.getsize(out_zip)/1024:.1f} KB, POSIX / paths verified)')
`;

const pyCmd = process.platform === 'win32' ? 'python' : 'python3';
execFileSync(pyCmd, ['-c', pyScript, ROOT, OUT_ZIP, ...INCLUDE_TOP], { stdio: 'inherit' });

if (process.argv.includes('--verify-unpack')) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'su-unpack-'));
  try {
    execFileSync(pyCmd, ['-c', `import zipfile, sys; zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2])`, OUT_ZIP, tmpDir], { stdio: 'inherit' });
    execFileSync(process.execPath, [path.join(tmpDir, 'scripts/validate-components.js')], { stdio: 'inherit' });
    execFileSync(process.execPath, ['--test', path.join(tmpDir, 'tests/unit/core-modules.test.js'), path.join(tmpDir, 'tests/integration/lifecycle-and-overlay.test.js')], { stdio: 'inherit' });
    console.log(`[OK] Unpack verification passed in ${tmpDir}`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}
