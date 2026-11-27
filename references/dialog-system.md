# Dialog System Reference (v0.2.0)

## Default Modal Backdrop Policy

All modal dialogs (`alert`, `confirm`, `prompt`, `custom`) default to **blurred + dimmed** backdrop:
- `material: 'blur'`
- `blurRadius: 12`
- `opacity: 0.4`
- `blurMotion: 'auto'` (`'auto' | 'progressive' | 'fixed' | 'none'`)
- `dimmingMotion: 'progressive'`
- `motion.preset: 'spring'` (`'spring' | 'destructive' | 'gentle'`)

## API

```js
const { confirmed } = await SurfaceUI.Dialog.confirm({
  title: '確認刪除',
  description: '此操作無法復原。',
  danger: true,
  backdrop: {
    material: 'blur',
    blurRadius: 12,
    opacity: 0.4,
    blurMotion: 'auto',
    dimmingMotion: 'progressive'
  },
  motion: { preset: 'spring' }
});
```

## Blur Modes

- **`auto` (Default)**: Evaluates `prefers-reduced-motion`, `prefers-reduced-transparency`, `@supports (backdrop-filter)`, and `SurfaceUI.Motion.getQualityTier()` **before** opening (never mid-animation). Uses `progressive` on `full` tier, `fixed` on `balanced`/`lightweight` or reduced-motion, and `none` when blur is unsupported or reduced-transparency is requested. Never disables blur solely by screen width.
- **`progressive`**: Animates `backdrop-filter: blur(0px) -> blur(Rpx)` alongside opacity.
- **`fixed`**: Keeps `backdrop-filter: blur(Rpx)` constant while fading `.su-modal-blur` opacity `0 -> 1`.
- **`none`**: Dimming scrim only (`.su-modal-dimming`), full panel spring animation preserved.

## Layer Architecture

`.su-modal-root` (`opacity: 1`) -> `.su-modal-scrim` (`.su-modal-blur` + `.su-modal-dimming`) + `.su-modal-panel`. Panel scale never inherits backdrop opacity.
