/* Surface UI — Component Playground Controller */
(function () {
  'use strict';

  const navBtns = Array.from(document.querySelectorAll('.pg-nav-btn'));
  const sections = Array.from(document.querySelectorAll('.pg-section'));
  const pageTitle = document.getElementById('pg-header-title');
  const pageSub = document.getElementById('pg-header-sub');
  const scrollEl = document.getElementById('pg-scroll');
  const headerEl = document.getElementById('pg-header');

  if (window.DynamicMaskSystem && scrollEl) {
    window.DynamicMaskSystem.attach(scrollEl, { header: headerEl, maskSize: 32 });
  }

  function activateSection(id, btn) {
    sections.forEach((s) => s.classList.toggle('is-active', s.id === `sec-${id}`));
    navBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
    if (btn && pageTitle) pageTitle.textContent = btn.textContent.trim();
    if (btn && pageSub) pageSub.textContent = btn.dataset.sub || 'Interactive Surface UI module playground';
    if (scrollEl) scrollEl.scrollTop = 0;
    // Pause decorative loader when Loaders section is hidden
    if (id === 'loaders') startLoader(document.getElementById('pg-loader-curve')?.value || 'rose');
    else loaderHandle?.stop();
  }

  navBtns.forEach((btn) => {
    btn.addEventListener('click', () => activateSection(btn.dataset.section, btn));
  });

  // Theme toggle
  const themeBtn = document.getElementById('pg-theme-toggle');
  themeBtn?.addEventListener('click', () => {
    const isDark = document.documentElement.dataset.theme === 'dark';
    document.documentElement.dataset.theme = isDark ? 'light' : 'dark';
    themeBtn.textContent = isDark ? 'Dark Mode' : 'Light Mode';
  });

  // Surface Morph Playground
  const morphTrigger = document.getElementById('pg-morph-trigger');
  const morphW = document.getElementById('pg-morph-w');
  const morphAlign = document.getElementById('pg-morph-align');
  const morphMat = document.getElementById('pg-morph-mat');
  const morphStiff = document.getElementById('pg-morph-stiff');
  const morphDamp = document.getElementById('pg-morph-damp');
  const morphSpeed = document.getElementById('pg-morph-speed');
  const morphDebugOut = document.getElementById('pg-morph-debug');

  morphSpeed?.addEventListener('change', () => window.SurfaceUI?.SurfaceMorph?.debug?.setSpeed(Number(morphSpeed.value)));
  let morphPaused = false;
  document.getElementById('pg-morph-pause')?.addEventListener('click', (e) => {
    morphPaused = !morphPaused;
    if (morphPaused) window.SurfaceUI?.SurfaceMorph?.debug?.pause();
    else window.SurfaceUI?.SurfaceMorph?.debug?.resume();
    e.currentTarget.textContent = morphPaused ? 'Resume' : 'Pause';
  });
  document.getElementById('pg-morph-step')?.addEventListener('click', () => window.SurfaceUI?.SurfaceMorph?.debug?.stepFrame());
  document.getElementById('pg-morph-inspect')?.addEventListener('click', () => {
    if (morphDebugOut) morphDebugOut.textContent = JSON.stringify(window.SurfaceUI?.SurfaceMorph?.debug?.inspect() || { status: 'closed' }, null, 2);
  });

  morphTrigger?.addEventListener('click', () => {
    const content = document.createElement('div');
    content.innerHTML = `
      <button type="button" class="morph-item" data-action="edit">
        <span class="morph-item-icon"><svg data-im-icon="pencil" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path data-im-part="body" d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg></span>
        <span>Rename Surface</span>
      </button>
      <button type="button" class="morph-item" data-action="submenu">
        <span class="morph-item-icon"><svg data-im-icon="download" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path data-im-part="arrow" d="M12 3v12m0 0-4-4m4 4 4-4"/><path data-im-part="tray" d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg></span>
        <span>Export Options</span>
        <span class="morph-item-chevron">&rsaquo;</span>
      </button>
      <div class="morph-divider"></div>
      <button type="button" class="morph-item danger" data-action="delete">
        <span class="morph-item-icon"><svg data-im-icon="trash" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path data-im-part="lid" d="M3 6h18M8 6V4h8v2"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg></span>
        <span>Delete Item</span>
      </button>
    `;
    const handle = window.SurfaceMorph.open(morphTrigger, {
      width: Number(morphW?.value) || 240,
      align: morphAlign?.value || 'center',
      material: morphMat?.value || 'reading',
      stiffness: Number(morphStiff?.value) || 195,
      damping: Number(morphDamp?.value) || 24.5,
      content,
      onOpened: (menu) => window.IconMotion?.bindContainer?.(menu)
    });

    content.querySelector('[data-action="submenu"]')?.addEventListener('click', (e) => {
      const subContent = document.createElement('div');
      subContent.className = 'submenu-inner';
      subContent.innerHTML = `
        <button type="button" class="morph-item submenu-option" data-sub="back"><strong>&lsaquo; Back</strong></button>
        <div class="morph-divider"></div>
        <button type="button" class="morph-item submenu-option" data-sub="json">Export JSON</button>
        <button type="button" class="morph-item submenu-option" data-sub="html">Export HTML</button>
      `;
      subContent.querySelector('[data-sub="back"]').addEventListener('click', () => window.SurfaceMorph.closeSubmenu());
      subContent.querySelectorAll('[data-sub="json"], [data-sub="html"]').forEach((btn) => {
        btn.addEventListener('click', () => {
          window.ToastSystem?.success(`Selected ${btn.textContent}`);
          handle?.close('action');
        });
      });
      window.SurfaceMorph.openSubmenu(e.currentTarget, { content: subContent });
    });

    content.querySelector('[data-action="edit"]')?.addEventListener('click', () => {
      window.ToastSystem?.info('Renamed item');
      handle?.close('action');
    });
    content.querySelector('[data-action="delete"]')?.addEventListener('click', () => {
      window.ToastSystem?.warning('Item moved to trash', { onUndo: () => window.ToastSystem?.success('Restored!') });
      handle?.close('action');
    });
  });

  // Capsule Choice / Segmented Control
  const segEl = document.getElementById('pg-segmented');
  if (segEl && window.ChoiceGroup) {
    window.ChoiceGroup.mount(segEl, {
      mode: 'radio',
      onChange: (val) => { document.getElementById('pg-seg-out').textContent = `Selected: ${val}`; }
    });
  }

  // Dialogs
  const getDlgOpts = () => ({
    backdrop: {
      material: document.getElementById('pg-dlg-blur')?.value === 'none' ? 'none' : 'blur',
      blurMotion: document.getElementById('pg-dlg-blur')?.value || 'auto',
      blurRadius: Number(document.getElementById('pg-dlg-rad')?.value) || 12,
      opacity: Number(document.getElementById('pg-dlg-op')?.value) || 0.4
    },
    motion: { preset: document.getElementById('pg-dlg-preset')?.value || 'spring' }
  });
  document.getElementById('pg-dlg-alert')?.addEventListener('click', () => {
    window.SurfaceUI.Dialog.alert({
      title: 'Surface UI Notice',
      description: 'Independent scrim and panel animations prevent opacity bleed.',
      ...getDlgOpts()
    });
  });
  document.getElementById('pg-dlg-confirm')?.addEventListener('click', async () => {
    const res = await window.SurfaceUI.Dialog.confirm({
      title: 'Delete Component?',
      description: 'This action demonstrates danger confirmation with Focus Trap.',
      danger: true,
      confirmText: 'Delete',
      ...getDlgOpts()
    });
    window.SurfaceUI.Toast?.info(`Confirm result: ${JSON.stringify(res)}`);
  });
  document.getElementById('pg-dlg-prompt')?.addEventListener('click', async () => {
    const res = await window.SurfaceUI.Dialog.prompt({
      title: 'Rename Workspace',
      label: 'Workspace Name',
      value: 'Surface UI Demo',
      validate: (v) => (!v.trim() ? 'Name cannot be empty' : null),
      ...getDlgOpts()
    });
    window.SurfaceUI.Toast?.info(`Prompt result: ${JSON.stringify(res)}`);
  });

  // Bottom Sheet
  document.getElementById('pg-sheet-open')?.addEventListener('click', () => {
    window.BottomSheet.open({
      label: 'Demo Sheet',
      content: '<h3 style="margin-top:0">Draggable Bottom Sheet</h3><p>Drag down or press Escape / click scrim to dismiss.</p><p>Integrated with OverlayManager focus trap and scroll lock.</p>'
    });
  });

  // Toast
  document.getElementById('pg-toast-undo')?.addEventListener('click', () => {
    window.ToastSystem.success('Archived 3 items', {
      onUndo: () => window.ToastSystem.info('Undo triggered!')
    });
  });

  // Icon Motion
  const iconStage = document.getElementById('pg-icon-stage');
  if (iconStage && window.IconMotion) {
    window.IconMotion.bindContainer(iconStage);
  }

  // Math Curve Loader (started on-demand when Loaders tab is active)
  const loaderHost = document.getElementById('pg-loader-host');
  let loaderHandle = null;
  function startLoader(curve = 'rose') {
    loaderHandle?.stop();
    if (!loaderHost) return;
    loaderHost.innerHTML = '';
    loaderHandle = window.MathCurveLoader.init({ container: loaderHost, curve });
  }
  document.getElementById('pg-loader-curve')?.addEventListener('change', (e) => startLoader(e.target.value));

  // Motion Easing Showcase
  document.getElementById('pg-easing-play')?.addEventListener('click', () => {
    document.querySelectorAll('.pg-easing-dot').forEach((dot) => {
      const curve = dot.dataset.curve;
      dot.animate(
        [{ transform: 'translateX(0px)' }, { transform: 'translateX(220px)' }, { transform: 'translateX(0px)' }],
        { duration: 1200, easing: curve }
      );
    });
  });

  // Multi-Selection
  const selGrid = document.getElementById('pg-select-grid');
  const selOut = document.getElementById('pg-select-out');
  if (selGrid && window.SelectionController) {
    const ctrl = window.SelectionController.create({
      container: selGrid,
      onChange: ({ selectedIds }) => {
        if (selOut) selOut.textContent = `Selected (${selectedIds.length}): ${selectedIds.join(', ') || 'none'}`;
      }
    });
    selGrid.querySelectorAll('.pg-select-card').forEach((card) => {
      card.addEventListener('click', (e) => ctrl.handleItemClick(card.dataset.selectId, e));
    });
    document.getElementById('pg-select-clear')?.addEventListener('click', () => ctrl.clear());
  }

  // Performance Diagnostics
  document.getElementById('pg-perf-sample')?.addEventListener('click', async () => {
    const out = document.getElementById('pg-perf-out');
    if (!out) return;
    out.textContent = 'Sampling frames for 1000ms...';
    const frames = await window.PerfDiagnostics.sampleFrames(1000);
    const snap = window.PerfDiagnostics.getSnapshot();
    out.textContent = JSON.stringify({ frames, snapshot: snap }, null, 2);
  });
})();
