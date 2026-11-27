/**
 * Surface UI — Capsule Choice & Segmented Control
 * Handles keyboard roving tabindex (ChoiceGroup) and dynamic-width sliding indicator.
 */
(function (root) {
  'use strict';
  if (root.ChoiceGroup) return;

  const owners = new WeakMap();
  const options = (group) => Array.from(group.querySelectorAll('[data-choice-option]'));
  const disabled = (option) => option.disabled || option.getAttribute('aria-disabled') === 'true' || !!option.closest?.('fieldset:disabled');

  function updateIndicator(group, selected) {
    const indicator = group.querySelector('.su-segmented__indicator');
    if (!indicator || !selected) return;
    const x = selected.offsetLeft;
    const w = selected.offsetWidth;
    if (w > 0) {
      indicator.style.width = `${w}px`;
      indicator.style.transform = `translate3d(${x}px, 0, 0)`;
    }
  }

  function sync(group, selected, mode = 'radio') {
    if (!group) return;
    if (mode === 'radio') {
      group.setAttribute('role', 'radiogroup');
      const items = options(group);
      const entry = items.find((opt) => opt === selected && !disabled(opt) && !opt.hidden)
        || items.find((opt) => !disabled(opt) && !opt.hidden);
      for (const option of items) {
        option.setAttribute('role', 'radio');
        option.setAttribute('aria-checked', String(option === selected));
        option.removeAttribute('aria-pressed');
        option.tabIndex = option === entry ? 0 : -1;
      }
      updateIndicator(group, selected || entry);
    } else {
      group.setAttribute('role', 'group');
      for (const option of options(group)) {
        const active = option.getAttribute('aria-pressed') === 'true';
        option.setAttribute('aria-pressed', String(active));
      }
    }
  }

  function mount(group, { signal, mode = 'radio', onChange } = {}) {
    if (!group || signal?.aborted) return { unmount() {} };
    owners.get(group)?.unmount();

    const onClick = (event) => {
      const option = event.target.closest?.('[data-choice-option]');
      if (!option || !group.contains(option) || disabled(option)) return;
      if (mode === 'radio') {
        sync(group, option, 'radio');
        onChange?.(option.dataset.value ?? option.textContent.trim(), option);
      } else {
        const next = option.getAttribute('aria-pressed') !== 'true';
        option.setAttribute('aria-pressed', String(next));
        const selected = options(group).filter((o) => o.getAttribute('aria-pressed') === 'true');
        onChange?.(selected.map((o) => o.dataset.value ?? o.textContent.trim()), selected);
      }
    };

    const keydown = (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || !['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
      const items = options(group).filter((option) => !disabled(option) && !option.hidden);
      const target = event.target.closest?.('[data-choice-option]');
      const index = items.indexOf(target);
      if (index < 0 || !items.length) return;
      const rtl = root.getComputedStyle?.(group)?.direction === 'rtl';
      const forward = event.key === 'ArrowDown' || event.key === (rtl ? 'ArrowLeft' : 'ArrowRight');
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (index + (forward ? 1 : -1) + items.length) % items.length;
      event.preventDefault();
      items[next].focus({ preventScroll: true });
      items[next].click();
    };

    const resizeObs = typeof root.ResizeObserver === 'function'
      ? new root.ResizeObserver(() => {
          const active = options(group).find((o) => o.getAttribute('aria-checked') === 'true');
          if (active) updateIndicator(group, active);
        })
      : null;
    resizeObs?.observe(group);

    group.addEventListener('click', onClick);
    group.addEventListener('keydown', keydown);

    let disposed = false;
    const owner = {
      unmount() {
        if (disposed) return;
        disposed = true;
        group.removeEventListener('click', onClick);
        group.removeEventListener('keydown', keydown);
        resizeObs?.disconnect();
        signal?.removeEventListener('abort', owner.unmount);
        if (owners.get(group) === owner) owners.delete(group);
      }
    };
    owners.set(group, owner);
    signal?.addEventListener('abort', owner.unmount, { once: true });

    const initial = options(group).find((opt) => opt.getAttribute('aria-checked') === 'true' || opt.getAttribute('aria-pressed') === 'true');
    sync(group, initial, mode);
    return owner;
  }

  root.ChoiceGroup = { mount, sync, updateIndicator };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.ChoiceGroup;
})(typeof window !== 'undefined' ? window : globalThis);
