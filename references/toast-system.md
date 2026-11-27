# Toast & Undo System

- **Design Intent**: Non-blocking toast stack with `info`, `success`, `warning`, `error`, `loading` variants, duplicate message coalescing, and Undo callback.
- **Dependencies**: `toast.css`, `toast.js`.
- **API**: `SurfaceUI.Toast.show(msg, { variant, duration, onUndo, undoLabel })`, `.success()`, `.error()`, `.warning()`, `.info()`, `.loading()`, `.dismissAll()`.
- **Example**: [toast.html](../assets/examples/toast.html)
- **Maturity**: Stable
