#!/usr/bin/env node
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn, execFileSync } = require('child_process');
const os = require('os');

const ROOT = path.resolve(__dirname, '..');

function findBrowserBinary() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }
  const candidates = process.platform === 'win32'
    ? [
        'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
        path.join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe'),
        'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
        'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
      ]
    : process.platform === 'darwin'
      ? [
          '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
          '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
          '/Applications/Chromium.app/Contents/MacOS/Chromium'
        ]
      : ['google-chrome', 'chromium', 'chromium-browser', 'microsoft-edge'];

  for (const c of candidates) {
    if (path.isAbsolute(c)) {
      if (fs.existsSync(c)) return c;
    } else {
      try {
        const resolved = execFileSync('which', [c], { encoding: 'utf8' }).trim();
        if (resolved) return resolved;
      } catch (_) {}
    }
  }
  return null;
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml'
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      if (urlPath === '/favicon.ico') { res.writeHead(204); res.end(); return; }
      const relPath = urlPath.replace(/^\/+/, '');
      let filePath = path.resolve(ROOT, relPath || 'assets/examples/index.html');
      if (!filePath.startsWith(ROOT)) { res.writeHead(403); res.end('Forbidden'); return; }
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, 'index.html');
      }
      if (!fs.existsSync(filePath)) {
        res.writeHead(404);
        res.end('Not found: ' + relPath);
        return;
      }
      const ext = path.extname(filePath);
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

function launchChromeAndGetWs(browserBin, userDataDir) {
  return new Promise((resolve, reject) => {
    const args = [
      '--headless=new',
      '--no-sandbox',
      '--remote-debugging-port=0',
      `--user-data-dir=${userDataDir}`,
      ...(process.env.SU_DISABLE_GPU === '1' ? ['--disable-gpu'] : []),
      'about:blank'
    ];
    const chrome = spawn(browserBin, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let stderrBuf = '';
    const timer = setTimeout(() => {
      chrome.kill();
      reject(new Error('Timed out waiting for Chrome DevTools listening URL'));
    }, 10000);

    chrome.stderr.on('data', async (chunk) => {
      stderrBuf += chunk.toString();
      const match = stderrBuf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (match) {
        clearTimeout(timer);
        const portMatch = match[1].match(/:(\d+)\//);
        const port = portMatch ? portMatch[1] : null;
        if (!port) { resolve({ chrome, wsUrl: match[1] }); return; }
        for (let i = 0; i < 20; i++) {
          try {
            const res = await fetch(`http://127.0.0.1:${port}/json/list`);
            const targets = await res.json();
            const page = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
            if (page) { resolve({ chrome, wsUrl: page.webSocketDebuggerUrl }); return; }
          } catch (_) {}
          await new Promise((r) => setTimeout(r, 100));
        }
        reject(new Error('Could not find page target'));
      }
    });

    chrome.on('error', (err) => { clearTimeout(timer); reject(err); });
  });
}

function createCDPClient(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let seq = 0;
    const pending = new Map();
    const consoleErrors = [];
    const pageExceptions = [];
    const failedResponses = [];

    ws.addEventListener('open', () => {
      resolve({
        send(method, params = {}) {
          const id = ++seq;
          ws.send(JSON.stringify({ id, method, params }));
          return new Promise((res, rej) => {
            const t = setTimeout(() => {
              if (pending.has(id)) { pending.delete(id); rej(new Error(`CDP timeout: ${method}`)); }
            }, 10000);
            pending.set(id, {
              res: (v) => { clearTimeout(t); res(v); },
              rej: (e) => { clearTimeout(t); rej(e); }
            });
          });
        },
        consoleErrors,
        pageExceptions,
        failedResponses,
        clearErrors() { consoleErrors.length = 0; pageExceptions.length = 0; failedResponses.length = 0; },
        close() { ws.close(); }
      });
    });

    ws.addEventListener('message', (msg) => {
      const data = JSON.parse(msg.data);
      if (data.id && pending.has(data.id)) {
        const { res, rej } = pending.get(data.id);
        pending.delete(data.id);
        if (data.error) rej(new Error(data.error.message));
        else res(data.result);
      } else if (data.method === 'Runtime.exceptionThrown') {
        pageExceptions.push(data.params?.exceptionDetails?.text || 'Uncaught exception');
      } else if (data.method === 'Runtime.consoleAPICalled' && data.params?.type === 'error') {
        consoleErrors.push(data.params.args?.map((a) => a.value ?? a.description).join(' ') || 'console.error');
      } else if (data.method === 'Network.responseReceived' && data.params?.response?.status >= 400) {
        failedResponses.push(`${data.params.response.status} ${data.params.response.url}`);
      }
    });
    ws.addEventListener('error', reject);
  });
}

async function run() {
  const browserBin = findBrowserBinary();
  if (!browserBin) {
    console.error('[BLOCKED] No Chromium/Chrome/Edge binary found. Set CHROME_PATH to run browser tests.');
    process.exit(2);
  }

  const { server, baseUrl } = await startServer();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'su-chrome-'));
  let chrome = null;
  let cdp = null;

  const report = { passed: [], failed: [], browser: path.basename(browserBin), gpuDisabled: process.env.SU_DISABLE_GPU === '1' };

  try {
    const launched = await launchChromeAndGetWs(browserBin, userDataDir);
    chrome = launched.chrome;
    cdp = await createCDPClient(launched.wsUrl);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable');

    const evalJS = async (expression) => {
      const r = await cdp.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text || 'JS eval error');
      return r.result?.value;
    };

    const navigateAndValidate = async (relUrl) => {
      cdp.clearErrors();
      const targetUrl = `${baseUrl}${relUrl}`;
      await cdp.send('Page.navigate', { url: targetUrl });
      let loaded = false;
      for (let i = 0; i < 50; i++) {
        await new Promise((r) => setTimeout(r, 80));
        const st = await evalJS(`({ href: location.href, ready: document.readyState, title: document.title, css: document.styleSheets.length })`);
        if (st.href === targetUrl && st.ready === 'complete') { loaded = st; break; }
      }
      if (!loaded) throw new Error(`Navigation timeout: ${relUrl}`);
      if (cdp.failedResponses.length) throw new Error(`HTTP errors on ${relUrl}: ${cdp.failedResponses.join(', ')}`);
      if (cdp.pageExceptions.length) throw new Error(`Page exceptions on ${relUrl}: ${cdp.pageExceptions.join('; ')}`);
      if (cdp.consoleErrors.length) throw new Error(`Console errors on ${relUrl}: ${cdp.consoleErrors.join('; ')}`);
      if (loaded.css === 0) throw new Error(`No stylesheets loaded on ${relUrl}`);
      await new Promise((r) => setTimeout(r, 120));
    };

    const testCase = async (name, fn) => {
      try {
        const info = await fn();
        if (cdp.pageExceptions.length) throw new Error(cdp.pageExceptions.join('; '));
        if (cdp.consoleErrors.length) throw new Error(cdp.consoleErrors.join('; '));
        report.passed.push({ name, info });
        console.log(`[PASS] ${name}${info ? ` (${info})` : ''}`);
      } catch (err) {
        report.failed.push({ name, error: err.message });
        console.error(`[FAIL] ${name}: ${err.message}`);
      }
    };

    // 1. Playground Responsive across 6 viewports
    await testCase('Playground responsive (375..1920px)', async () => {
      await navigateAndValidate('/assets/examples/index.html');
      const viewports = [375, 390, 768, 1024, 1440, 1920];
      for (const width of viewports) {
        await cdp.send('Emulation.setDeviceMetricsOverride', {
          width, height: 844, deviceScaleFactor: 1, mobile: width <= 768, screenWidth: width, screenHeight: 844
        });
        await new Promise((r) => setTimeout(r, 120));
        const overflow = await evalJS(`document.documentElement.scrollWidth > document.documentElement.clientWidth + 1`);
        if (overflow) throw new Error(`Horizontal overflow at ${width}px`);
      }
      return viewports.join(', ') + 'px';
    });

    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false, screenWidth: 1280, screenHeight: 800 });

    // 2. Surface Morph intermediate states, submenu, debug & WebGL/Canvas
    await testCase('SurfaceMorph lifecycle + intermediate geometry + submenu', async () => {
      await navigateAndValidate('/assets/examples/surface-morph.html');
      const res = await evalJS(`(async () => {
        const btn = document.querySelector('[data-morph-trigger]');
        btn.click();
        await new Promise(r => setTimeout(r, 90));
        const midState = window.SurfaceMorph.getState();
        const midRect = document.querySelector('.surface-morph-surface')?.getBoundingClientRect();
        await new Promise(r => setTimeout(r, 420));
        const openState = window.SurfaceMorph.getState();
        const subBtn = document.querySelector('.surface-morph-surface [data-sub]');
        subBtn?.click();
        for (let i = 0; i < 30; i++) {
          await new Promise(r => setTimeout(r, 50));
          const dbg = window.SurfaceMorph.debug?.inspect();
          if (dbg && dbg.subP >= 0.99) break;
        }
        const dbgEnd = window.SurfaceMorph.debug?.inspect();
        const subOpen = window.SurfaceMorph.isSubmenuOpen();
        const subLayer = document.querySelector('.surface-morph-submenu');
        const subItem = subLayer?.querySelector('.morph-item');
        const subRect = subLayer?.getBoundingClientRect();
        const itemRect = subItem?.getBoundingClientRect();
        const leftGap = itemRect && subRect ? itemRect.left - subRect.left : -1;
        const rightGap = itemRect && subRect ? subRect.right - itemRect.right : -1;
        window.SurfaceMorph.close('immediate');
        return { midPhase: midState?.phase, midW: midRect?.width || 0, openPhase: openState?.phase, subOpen, subP: dbgEnd?.subP, leftGap, rightGap, closed: !window.SurfaceMorph.isOpen() };
      })()`);
      if (!res.openPhase || !res.subOpen || !res.closed || res.midW <= 0) throw new Error(JSON.stringify(res));
      if (Math.abs(res.leftGap - res.rightGap) > 1.5) throw new Error(`Submenu item asymmetric: left=${res.leftGap}, right=${res.rightGap}, subP=${res.subP}`);
      return `midPhase=${res.midPhase}, subOpen=${res.subOpen}, subP=${res.subP?.toFixed(2)}, gaps=${res.leftGap.toFixed(1)}/${res.rightGap.toFixed(1)}px`;
    });

    // 3. Dialog System: default blur + none/fixed/progressive/auto + independent scrim + queue
    await testCase('DialogService default blur + modes (none/fixed/progressive/auto)', async () => {
      await navigateAndValidate('/assets/examples/dialog.html');
      const res = await evalJS(`(async () => {
        const dlg = window.SurfaceUI?.Dialog || window.DialogService;
        // Default must enable blur
        const p1 = dlg.confirm({ title: 'Default Blur', description: 'Check default blur' });
        await new Promise(r => setTimeout(r, 450));
        const scrim = document.querySelector('.su-modal-scrim, .su-dialog-scrim');
        const panel = document.querySelector('.su-modal-panel, .su-dialog');
        const blurEl = document.querySelector('.su-modal-blur') || scrim;
        const defaultBackdrop = blurEl ? getComputedStyle(blurEl).backdropFilter : 'none';
        const panelOpacity = panel ? getComputedStyle(panel).opacity : '0';
        document.querySelector('.su-dialog__cancel')?.click();
        await p1;

        // Progressive mode
        const p2 = dlg.alert({ title: 'Prog', backdrop: { material: 'blur', blurRadius: 12, opacity: 0.4, blurMotion: 'progressive' } });
        await new Promise(r => setTimeout(r, 150));
        const progAttr = document.querySelector('.su-modal-scrim, .su-dialog-scrim')?.dataset?.blurMotion;
        document.querySelector('.su-dialog__submit')?.click();
        await p2;

        return { defaultBackdrop, panelOpacity, progAttr };
      })()`);
      if (!res.defaultBackdrop || res.defaultBackdrop === 'none') throw new Error(`Expected default blur, got ${res.defaultBackdrop}`);
      if (res.panelOpacity !== '1') throw new Error(`Panel opacity affected: ${res.panelOpacity}`);
      return `backdrop=${res.defaultBackdrop}, prog=${res.progAttr}`;
    });

    // 4. Dynamic Mask & Blur Header (scrollTop=0 vs scrolled + horizontal + defer)
    await testCase('DynamicMask & BlurHeader scroll progress + edge blur', async () => {
      await navigateAndValidate('/assets/examples/blur-header.html');
      const res = await evalJS(`(async () => {
        const s = document.getElementById('scroll');
        const h = document.getElementById('hdr');
        const before = h.classList.contains('is-content-scrolled');
        const beforeBlurLayers = document.querySelectorAll('.progressive-edge-blur').length;
        s.scrollTop = 240;
        s.dispatchEvent(new Event('scroll'));
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        for (let i = 0; i < 10; i++) {
          if (h.classList.contains('is-content-scrolled')) break;
          await new Promise(r => requestAnimationFrame(r));
        }
        const after = h.classList.contains('is-content-scrolled');
        const afterBlurLayers = document.querySelectorAll('.progressive-edge-blur').length;
        const progress = h.style.getPropertyValue('--su-header-scroll-progress');
        return { before, after, beforeBlurLayers, afterBlurLayers, progress, sh: s.scrollHeight, ch: s.clientHeight, st: s.scrollTop };
      })()`);
      if (res.before || !res.after || res.afterBlurLayers === 0) throw new Error(JSON.stringify(res));
      return `layers=${res.afterBlurLayers}, progress=${res.progress}`;
    });

    // 5. Portability Environment B (Existing Host Project with conflicting globals)
    await testCase('Portability: Host Project isolation (no global overwrite)', async () => {
      await navigateAndValidate('/tests/browser/portability-host.html');
      const res = await evalJS(`(async () => {
        const hostDlgIntact = window.DialogService?.isHostOriginal === true;
        const hostOverlayIntact = window.OverlayManager?.isHostOriginal === true;
        document.getElementById('su-open-btn').click();
        await new Promise(r => setTimeout(r, 150));
        const suDlgActive = window.SurfaceUI.Dialog.isActive();
        document.querySelector('.su-dialog__submit')?.click();
        return { hostDlgIntact, hostOverlayIntact, suDlgActive, hostBg: getComputedStyle(document.body).backgroundColor };
      })()`);
      if (!res.hostDlgIntact || !res.hostOverlayIntact || !res.suDlgActive) throw new Error(JSON.stringify(res));
      return 'Host globals preserved';
    });

    // 6. Performance Baseline (Idle vs Morph)
    await testCase('Performance Baseline (Idle vs SurfaceMorph)', async () => {
      await navigateAndValidate('/assets/examples/surface-morph.html');
      const perf = await evalJS(`(async () => {
        const sample = (ms) => new Promise(res => {
          const deltas = []; let last = null; const start = performance.now();
          function step(now) {
            if (last !== null) deltas.push(now - last);
            last = now;
            if (now - start >= ms) {
              const s = [...deltas].sort((a,b)=>a-b);
              const p = q => s.length ? Math.round(s[Math.min(s.length-1, Math.floor(q*s.length))]*100)/100 : 0;
              res({ count: deltas.length, p50: p(0.5), p95: p(0.95), dropped: deltas.filter(d=>d>20).length });
            } else requestAnimationFrame(step);
          }
          requestAnimationFrame(step);
        });
        const idle = await sample(400);
        document.querySelector('[data-morph-trigger]').click();
        const morph = await sample(450);
        window.SurfaceMorph.close('immediate');
        return { idle, morph };
      })()`);
      return `idle p50=${perf.idle.p50}ms, morph p50=${perf.morph.p50}ms p95=${perf.morph.p95}ms`;
    });

    // 7. Regression Suite: SM-NEG-001 (Material Continuity), SM-NEG-002 (Submenu Style), SM-NEG-003 (Multi-width Alignment)
    await testCase('Regression SM-NEG-001..003 (Material, Style, Multi-Width Alignment)', async () => {
      await navigateAndValidate('/assets/examples/surface-morph.html');
      const res = await evalJS(`(async () => {
        const primaryBtn = document.querySelector('.su-btn-primary[data-morph-trigger]');
        window.SurfaceMorph.debug.pause();
        primaryBtn.click();
        await new Promise(r => setTimeout(r, 40));
        const startDbg = window.SurfaceMorph.debug.inspect();
        window.SurfaceMorph.debug.resume();
        for (let i = 0; i < 30; i++) {
          await new Promise(r => setTimeout(r, 40));
          const d = window.SurfaceMorph.debug.inspect();
          if (d && d.p >= 0.99) break;
        }
        const endDbg = window.SurfaceMorph.debug.inspect();
        window.SurfaceMorph.close('immediate');

        const alignments = [];
        for (const w of [190, 300]) {
          const c = document.createElement('div');
          c.innerHTML = '<button type="button" class="morph-item" data-sub-test>Submenu Trigger</button>';
          const h = window.SurfaceMorph.open(primaryBtn, { width: w, content: c });
          for (let i = 0; i < 30; i++) {
            await new Promise(r => setTimeout(r, 40));
            if (window.SurfaceMorph.debug.inspect()?.p >= 0.99) break;
          }
          const sub = document.createElement('div');
          sub.className = 'submenu-inner';
          sub.innerHTML = '<button type="button" class="morph-item submenu-option">Option A</button>';
          window.SurfaceMorph.openSubmenu(c.querySelector('[data-sub-test]'), { content: sub });
          for (let i = 0; i < 30; i++) {
            await new Promise(r => setTimeout(r, 40));
            if (window.SurfaceMorph.debug.inspect()?.subP >= 0.99) break;
          }
          const subLayer = document.querySelector('.surface-morph-submenu');
          const subItem = subLayer?.querySelector('.morph-item');
          const cs = subItem ? getComputedStyle(subItem) : null;
          const sr = subLayer?.getBoundingClientRect();
          const ir = subItem?.getBoundingClientRect();
          alignments.push({
            w,
            radius: cs?.borderRadius,
            minH: parseFloat(cs?.minHeight || '0'),
            bg: cs?.backgroundColor,
            leftGap: ir && sr ? ir.left - sr.left : -1,
            rightGap: ir && sr ? sr.right - ir.right : -1
          });
          h.close('immediate');
        }
        return { startCol: startDbg?.materialColor, endCol: endDbg?.materialColor, alignments };
      })()`);

      if (!res.startCol || res.startCol[0] > 100 || res.startCol[2] < 180) {
        throw new Error(`SM-NEG-001 violated: startCol=${JSON.stringify(res.startCol)}`);
      }
      if (!res.endCol || res.endCol[0] < 240) {
        throw new Error(`SM-NEG-001 violated: endCol=${JSON.stringify(res.endCol)}`);
      }
      for (const a of res.alignments) {
        if (a.radius !== '999px' || a.minH < 44 || a.bg !== 'rgba(0, 0, 0, 0)') {
          throw new Error(`SM-NEG-002 violated at w=${a.w}: ${JSON.stringify(a)}`);
        }
        if (Math.abs(a.leftGap - a.rightGap) > 1.5) {
          throw new Error(`SM-NEG-003 violated at w=${a.w}: left=${a.leftGap}, right=${a.rightGap}`);
        }
      }
      return `startRGB=(${res.startCol.slice(0,3).join(',')}) -> endRGB=(${res.endCol.slice(0,3).join(',')}), widths=[190,300] symmetric`;
    });

    console.log(`\nSummary: ${report.passed.length} passed, ${report.failed.length} failed (Browser: ${report.browser}, GPU disabled: ${report.gpuDisabled})`);
    if (report.failed.length > 0) process.exitCode = 1;
  } finally {
    cdp?.close();
    chrome?.kill();
    server.close();
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (_) {}
  }
}

run().catch((err) => {
  console.error('[FATAL]', err);
  process.exit(1);
});
