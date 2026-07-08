## SEO 與效能不變量

Applies to: 所有影響 `<head>`、結構化資料、圖片、動畫、robots/sitemap 的變更。

### Head / Meta（由 BaseHead.astro 統一輸出）

- 每頁必有：`title`（頁面標題 + 分隔符 + 站名，經 BaseLayout props）、`description`（可覆寫，預設 `SITE.description`）、canonical（由 `Astro.site` + 路徑組成；`format: 'file'` 下首頁正規化回 `/`）。
- OG + Twitter card 完整輸出；分享圖預設 `SITE.ogImage`（1200×630），頁面可覆寫。
- 語系：`<html lang="zh-Hant-TW">`、`og:locale` 從 `SITE.ogLocale`。
- 新頁面**一律**經 `BaseLayout` 取得完整 head — 不允許自建 `<head>`。

### 測試站防爬（環境變數驅動，禁止人工換檔）

- `PUBLIC_ENV !== 'production'` → BaseHead 自動輸出 noindex meta，`src/pages/robots.txt.ts` 自動輸出 `Disallow: /`。
- 正式上線 = build 時 `PUBLIC_ENV=production`，不是改程式碼。
- 不得在 `public/` 放靜態 robots.txt（會蓋掉動態版）。
- 強制不收錄的頁（404、demo、感謝頁）用 `noindex` prop；demo 頁同時要被 sitemap filter 排除（`astro.config.mjs`）。

### 結構化資料（JSON-LD）

- 全站 Organization + WebSite `@graph` 由 `JsonLd.astro` 輸出，欄位一律來自 `src/config/site.ts` — 元件內不硬編碼公司資訊。
- 空字串/空陣列欄位**不輸出**（`compact()`）；不填假資料充數。
- `SearchAction` 預設關閉（`SITE.searchAction`），有站內搜尋才開。
- 內頁特殊型態（文章、商品）在頁面 `slot="head"` 加對應 JSON-LD；商品頁範例見 README/`SEO` 註解。
- 麵包屑用 `Breadcrumbs.astro`（schema.org BreadcrumbList microdata），不要自己拼。

### 圖片（防 CLS / 護 LCP）

- 所有 `<img>` 一律帶 `width`/`height`（或 `astro:assets` 自動附上）。
- 非首屏圖 `loading="lazy"`；首屏主圖**不 lazy**。
- **LCP 元素（hero 標題/主圖）不得被動畫藏住**：不用 CSS `opacity:0` 初始狀態；GSAP 效果用 `gsap.set()` 設初始（JS 失效時內容完整可見）。
- OG 分享圖規格：1200×630；touch icon：180×180。

### 動畫與 JS 載入

- GSAP 按頁載入（元件內 `<script>`），絕不進 BaseLayout 全站載。
- 每個動畫都有 `prefers-reduced-motion` 保護（CSS 層 global.css 已有總開關；JS 層各效果自行 guard）。
- ScrollSmoother 需明確理由並在 PR 說明風險（改變捲動容器結構，交接後後端整合成本高；handoff 案避免）。

### 字型

- Webfont 用 preconnect + `display=swap` 的非阻塞載入模式（BaseHead 內既有寫法）；換品牌字型時同步更新 `@theme` 的 `--font-*`。

### Sitemap

- `@astrojs/sitemap` 自動產生；noindex 的頁面必須加進 config 的 `filter` 排除。
- sitemap URL 與 canonical 一致（`serialize` 補 `.html`，勿移除）。

### Lighthouse / CWV

- Lighthouse 分數只當參考，不當驗收目標；但 CLS 來源（無尺寸圖、動態插入內容）與 LCP 阻塞（動畫藏首屏、阻塞字型）屬於 CRITICAL 級 review finding。
