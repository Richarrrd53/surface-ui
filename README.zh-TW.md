# Surface UI

**Interfaces in motion.**

[English](README.md)

一套專為 AI Coding Agent 與現代原生 Web 專案設計的模組化設計系統與動態互動函式庫，專注於流暢互動、視覺連續性、無障礙支援與效能感知實作。

> **專案狀態：** 私人開發 Repository（`"private": true`、`"license": "UNLICENSED"`），目前尚未提供公開授權。上游參考專案與授權查核狀態請參閱 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

---

## 專案定位

Surface UI 同時涵蓋七個互補面向：

1. **Agent Skill** — 透過 `SKILL.md`、`references/` 與 `scripts/package-skill.js` 封裝為可攜式 Skill 套件（輸出至 `dist/skill.zip`）。
2. **可重用 Web 元件** — 位於 `assets/components/` 的零依賴 Vanilla HTML/CSS/JS 元件。
3. **UI Design System** — 位於 `assets/tokens/` 的語意化色彩、字級、圓角與動態 Tokens。
4. **Motion Library** — `MotionCoordinator`、WebGL SDF + Canvas 2D `SurfaceMorph`、`GestureMotion` 彈簧系統、`IconMotion` 與 `RemovalMotion`。
5. **Interaction System** — `OverlayManager` 浮層租約、`DialogService` 背景模糊與壓暗分離策略、`BottomSheet`、`MenuSystem` 與 `TactileNavigation`。
6. **Component Playground** — 位於 `assets/examples/` 的互動式元件預覽與除錯環境。
7. **實作與防回歸規範** — 負面約束契約（`CORE-NEG-001`..`006`、`SM-NEG-001`..`003`）與自動化瀏覽器回歸測試。

---

## 快速開始

### 1. 本機預覽

請透過本機 HTTP 伺服器啟動預覽（WebGL Shader 與模組載入需要 HTTP 環境）：

```bash
npx serve .
# 或使用 Python：
python -m http.server 8080
```

接著開啟：

- `http://localhost:8080/assets/examples/index.html` — Component Playground
- `http://localhost:8080/assets/examples/surface-morph.html` — Surface Morph 與二級選單
- `http://localhost:8080/assets/examples/dialog.html` — 彈窗背景模糊與壓暗模式

### 2. 使用 `window.SurfaceUI` 命名空間整合

所有模組預設註冊於 `window.SurfaceUI`，不會覆寫宿主專案既有的全域物件：

```html
<link rel="stylesheet" href="assets/tokens/tokens.css">
<link rel="stylesheet" href="assets/core/motion.css">
<link rel="stylesheet" href="assets/components/dialog/dialog.css">

<script src="assets/core/motion-coordinator.js"></script>
<script src="assets/core/overlay-manager.js"></script>
<script src="assets/components/dialog/dialog.js"></script>
<script>
  window.SurfaceUI.Dialog.open({
    title: '確認操作',
    content: '確定要更新工作區設定嗎？'
  });
</script>
```

若宿主專案仍需相容舊版全域變數（如 `window.DialogService`、`window.OverlayManager`、`window.SurfaceMorph`），可在載入完 Surface UI 腳本後選用 `assets/core/legacy-adapter.js`；該轉接層僅在目標全域名稱為 `undefined` 時才會綁定。

### 3. 封裝為 Agent Skill

```bash
node scripts/package-skill.js --verify-unpack
```

封裝產物將輸出至 `dist/skill.zip` 並自動解壓驗證。

---

## 目錄結構

```text
surface-ui/
├── SKILL.md                    # Agent Skill 主規格與受保護互動契約
├── THIRD_PARTY_NOTICES.md      # 第三方來源與授權查核紀錄
├── assets/
│   ├── tokens/                 # 設計 Tokens（色彩、動態、層級、圓角）
│   ├── core/                   # motion-coordinator, overlay-manager, perf-diagnostics, legacy-adapter
│   ├── components/             # 14+ 獨立 Vanilla CSS/JS 元件
│   └── examples/               # 18+ 獨立 HTML 範例與 Playground
├── references/                 # 架構文件、負面約束、回歸目錄與發布指南
├── scripts/                    # validate-components.js, run-browser-tests.js, package-skill.js
├── tests/                      # 單元與整合測試（node:test）
└── .github/                    # Issue / PR 範本與 CI Workflow
```

---

## 受保護互動契約（Protected Interaction Contracts）

為避免關鍵互動品質退化，[SKILL.md](SKILL.md) 與 [references/negative-constraints.md](references/negative-constraints.md) 明確規範以下負面約束：

- **`SM-NEG-001`（材質連續性）：** `SurfaceMorph` 必須繼承來源按鈕實際色彩並平滑插值，禁止形變過程閃白或固定為白色。
- **`SM-NEG-002`（二級選單樣式）：** 展開後的二級選單按鈕必須保留 `.su-morph-action` / `.su-menu-item` 視覺樣式，禁止退化為瀏覽器預設按鈕。
- **`SM-NEG-003`（二級選單對齊）：** 二級選單必須在形變面板內保持對稱間距，禁止整體偏右。
- **`CORE-NEG-001`..`006`：** 作用域化的 `prefers-reduced-motion`、Dialog 模糊/壓暗分離、`OverlayManager` 焦點與 `inert` 復原、`DynamicMask` 孤立節點清理，以及執行期命名空間隔離。

---

## 驗證與測試

```bash
# 元件與結構完整性檢查
node scripts/validate-components.js

# 單元與整合測試
node --test tests/unit/*.test.js tests/integration/*.test.js

# Chromium CDP 無頭瀏覽器互動與回歸測試
node scripts/run-browser-tests.js

# Skill 封裝至 dist/skill.zip 並執行解壓驗證
node scripts/package-skill.js --verify-unpack
```

---

## AI 輔助開發說明

Surface UI 採用人機協作（AI-assisted Development）流程開發：由人類負責架構決策、來源邊界審查與互動品質把關，並結合 AI Coding Agent 進行模組抽離、跨檔案重構、文件整理與自動化測試建置。
