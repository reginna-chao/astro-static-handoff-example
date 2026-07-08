## Frontend Architecture Rules（Astro 靜態站）

Applies to: `src/`, `scripts/`, `public/`

### Tech Stack

- Astro 6（`output: 'static'`）+ TypeScript（strict）
- Tailwind CSS v4（`@tailwindcss/vite`；token 在 `src/styles/global.css` 的 `@theme`，無 tailwind.config）
- GSAP（ScrollTrigger / SplitText）— 元件內 `<script>` 載入，非 island
- SVG sprite（`src/icons/*.svg` → `scripts/build-sprite.mjs` → `public/sprite.svg`）
- 圖片：版型結構圖走 `public/images/`（原名直出），內容圖走 `astro:assets`（依專案性質調整，見 README「圖片策略」）
- 老框架/第三方直入檔案（Bootstrap、Foundation…）：優先 `pnpm add`；直入檔一律放 `public/vendor/`（lint/typecheck/prettier 跳過、原樣直出），引用用傳統標籤 + `is:inline`。**不要**把 vendor 檔散落在其他目錄

### 交接乾淨度不變量（本專案的核心紀律 — 違反即 build 失敗）

預設（handoff 模式）產物必須能被後端手動切進 template 引擎，因此：

1. **禁 scoped `<style>`** — 會注入 `data-astro-cid-*` 汙染 markup。樣式一律 Tailwind utility（寫在 markup）+ `src/styles/global.css`。唯一例外：`<noscript>` 內的降級樣式須加 `is:inline`。
2. **禁 `client:*` island** — 會產生 `<astro-island>` 與 hydration runtime。互動/特效一律元件內 `<script>`（Vite 自動 per-page 打包）。
3. **禁 `<ClientRouter />`（View Transitions）** — 只有 `DEPLOY_MODE=direct` 的直接上線案可在 BaseLayout 開啟。
4. **資產可預測命名** — 不做 hash；命名邏輯在 `astro.config.mjs` 的 `handoffAssetNamesPlugin`，不要繞過。
5. **輸出 HTML 可讀、無框架雜訊** — `compressHTML: false`；不 inline CSS/JS。

`scripts/check-handoff.mjs` 在每次 `pnpm build` 後自動驗證上述不變量；**絕不允許**用修改檢查腳本、跳過檢查的方式讓 build 過。

### 樣式重用紀律（先查再造）

交接優先的專案裡，同一串 utility 手抄多份 = 把設計決策散落各頁，後端每處各自維護。因此新增任何 UI 區塊前，強制依序：

1. **先查**：讀 `docs/projects/COMPONENTS.md`（元件註冊表）— 這是「先查再造」協議的查找對象。
2. **相似則重用**：視覺結構與既有元件相似 → 優先重用，差異用 props 或 modifier class 解決，**禁止另起新結構**。
3. **確無可重用才建新**：新建元件後**必須同步更新 `docs/projects/COMPONENTS.md`**（新增/改 props/改用途/改使用頁面皆須更新）。

其他規則：

- **三次規則**：同一份 utility 組合出現第 3 次 → 必須抽成 Astro 元件或 `@layer components`，並**回頭改寫前兩處**。
- **抽象優先序**：Astro 元件 > `@layer components` > 重複 utility。
- **section 語意掛鉤**（handoff 案）：所有 section 級區塊根元素必須掛語意 class（可無樣式），作為交接後 CSS 單向維護掛鉤（override 不需動後端模板）；命名沿用 global.css 輕量 BEM 慣例（如 `home-hero`、`contact-info`、`fx-demo__end`）。
- **強制驗證**：`pnpm check:dup-styles` 在 build 前把關 —— 正規化後相同、token 數 ≥ 4、出現 ≥ 3 處、跨 ≥ 2 檔的 utility 組合 → **失敗**；`<section>` 缺語意掛鉤 → **警告**。含模板插值的動態 class（`class={...}` / `class:list`）不列入靜態比對。**絕不修改檢查腳本放水。**

### Project Structure

```
src/
├── config/site.ts        # 站台/品牌設定（唯一來源）
├── lib/                  # 可測試的純函式（無 Astro 相依）
├── layouts/BaseLayout.astro
├── components/           # BaseHead / JsonLd / Header / Footer / Loader / GoTop /
│   │                     # Breadcrumbs / Icon / ScrollReveal
│   └── effects/          # GSAP 特效元件（PinSection / HorizontalScroll / SplitTextIntro）
├── styles/global.css     # 唯一 CSS 進入點：@theme token + 基礎層 + 少量 BEM 元件層
├── icons/                # sprite 來源 SVG（currentColor）
├── content/              # services / works / news（Markdown，schema 見 content.config.ts）
└── pages/                # 每頁一檔；demo/ 交付時可刪
scripts/                  # build-sprite / check-handoff（純 Node、無外部相依）
```

### Coding Conventions

- `.astro` 元件：Props 用 `interface Props` 定義並加 JSDoc 註解（業務語意可用繁中）。
- 檔案 < 200 行；過長就拆子元件或抽 `src/lib/`。
- 巢狀 ≤ 3 層、無巢狀三元運算子、禁 `any`（用 `unknown` + type guard）。
- 樣式決策順序：Tailwind utility（markup）→ `@theme` token（跨處共用值）→ global.css 元件層（utility 寫起來很痛的：複雜偽元素、@keyframes、GSAP 狀態 class，輕量 BEM 命名）。**永遠不是 scoped `<style>`**。
- 顏色/間距一律 token（`var(--color-*)` / utility），不硬編碼。
- UI 文案繁體中文（台灣）；佔位內容標明「佔位」。

### Component `<script>` Conventions

- 用 `document.querySelectorAll` 掛效果，元件不存在時安靜退出（guard early return）。
- scroll/resize 一律 rAF-throttle + `{ passive: true }`。
- GSAP：初始/隱藏狀態用 `gsap.set()` 設定（**不用 CSS `opacity:0`** — 保護 LCP 且 JS 失效時內容可見）；一律 `prefers-reduced-motion` 保護；ScrollTrigger pin/橫向捲動參考 `src/components/effects/` 現有寫法。
- 簡單效果（淡入、視差、進度）優先原生 CSS / `.js-ani` + `ScrollReveal`，不動用 GSAP。

### SEO 連動

任何 head/meta/結構化資料/圖片相關變更，同時遵守 `.claude/rules/seo.md`。

### Commands

- `pnpm dev` — 開發（自動先建 sprite）
- `pnpm build` — 建置 + check-handoff 驗證
- `pnpm typecheck` — `astro check`
- `pnpm lint` / `pnpm format`
- `pnpm test` — Vitest（見 `.claude/rules/test.md`）
