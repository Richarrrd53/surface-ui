# Migration Guide (From Native `alert`/`confirm`/`prompt` & Legacy CSS)

## Migrating Synchronous Native Dialogs

Native `window.alert()`, `window.confirm()`, and `window.prompt()` block the JS thread synchronously. `DialogService` is **asynchronous (Promise-based)** and does NOT monkey-patch `window.confirm` globally.

```js
// Before (synchronous):
if (window.confirm('Delete item?')) { deleteItem(); }

// After (async):
const { confirmed } = await DialogService.confirm({
  title: 'Delete item?',
  danger: true,
  confirmText: 'Delete'
});
if (confirmed) { await deleteItem(); }
```

## Migrating from StoryboardAI `--color-*` Tokens

StoryboardAI's `--color-brand-primary`, `--surface-floating-bg`, and `--layer-modal` map 1:1 to `--su-action-primary`, `--su-surface-floating-bg`, and `--su-layer-modal`.
