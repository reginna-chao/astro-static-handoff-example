## Testing Rules

靜態站的測試重心不是「頁面行為」，而是 **腳本邏輯 + SEO/交接不變量**。E2E（Playwright）刻意不在此專案範圍（無 API 串接；build 產物由 check-handoff 把關）。

### Framework & Tools

| Tool | Scope | Purpose |
|------|-------|---------|
| Vitest | `scripts/`、`src/lib/` | 純函式單元測試 |
| Vitest + Astro Container API | `src/components/` | 元件渲染成 HTML 字串斷言（不起瀏覽器） |

設定：`vitest.config.ts` 使用 `getViteConfig`（`astro/config`），與專案 Vite 設定一致。

### Test Locations

- `tests/unit/` — scripts 與 `src/lib/` 純函式
- `tests/component/` — Container API 元件測試

### 測試優先順序（價值由高到低）

1. **`scripts/check-handoff.mjs` 的偵測邏輯** — 交接品質守門員自己必須有測試：造假的髒 HTML（`data-astro-cid`、`<astro-island>`、VT 標記）要被抓到；`<noscript>` 內 style 要被豁免；hash 檔名判斷正確。
2. **`scripts/build-sprite.mjs` 的解析邏輯** — viewBox 抽取、symbol 組裝、空目錄行為。
3. **`src/lib/` 純函式** — 如 JSON-LD 的 `compact()` 空欄過濾。
4. **SEO 不變量的元件斷言**（Container API）— BaseHead 在非 production 輸出 noindex、production 不輸出；Breadcrumbs microdata 結構；JsonLd 空欄不輸出。

### Conventions

- Test business behavior, not implementation details.
- Table-driven tests for multi-input functions.
- 測試檔名：`{source}.test.ts`；describe = 函式/元件名；it = 預期行為（英文）。
- 測試必須清理狀態（temp 檔案、env stub）。
- **可測性重構原則**：scripts 的核心邏輯放 exported 純函式，CLI 執行用 entry guard 包住 — 測試 import 函式，不執行 side effect。

### Mock Policy

- 不需要 mock 網路（本專案測試不打網路）；檔案系統測試用 temp 目錄或直接餵字串給純函式。
- 環境變數：`vi.stubEnv()` + 動態 import（`src/config/site.ts` 的 `IS_PRODUCTION` 在模組載入時計算）。
- 不 mock Astro 內部 — 元件測試走官方 Container API。

### Commands

- `pnpm test` — Vitest run（CI 亦跑此指令）
- `pnpm test -- tests/unit/check-handoff` — 跑特定檔案

### Coverage 態度

不設數字目標；守住上述優先順序 1–4 有測試即為健康。新增 `scripts/` 邏輯或 `src/lib/` 函式時**必須**附測試；純 markup 元件不強制。
