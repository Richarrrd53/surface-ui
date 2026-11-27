# Overlay Manager Reference

## Modal Lease (`acquire`)

```js
const lease = OverlayManager.acquire({
  overlay,
  panel,
  initialFocus: inputEl,
  returnFocus: triggerEl,
  onEscape: () => close('escape')
});
// On close:
lease.release({ restoreFocus: true });
```

Handles sibling `inert` toggling, body scroll lock, `Tab` focus trapping, `Escape` handling, and focus restoration.

## Non-Modal Popover Lease (`acquirePopover`)

```js
const lease = OverlayManager.acquirePopover({
  panel: menuEl,
  trigger: triggerEl,
  signal: abortController.signal,
  onDismiss: (reason) => close(reason)
});
```

Automatically dismisses on `outside_click`, `escape`, `scroll`, `resize` (filtering virtual keyboard transitions), `focus_out`, `trigger_removed`, `navigation` (`AbortSignal`), or `modal` (when a modal opens).
