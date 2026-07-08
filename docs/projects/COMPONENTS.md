# 元件註冊表（COMPONENTS.md）

> 本檔是 AI「**先查再造**」協議的查找對象。新增任何 UI 區塊前，先讀本檔確認有無可重用元件；
> 新增或修改元件（含新增 props、改用途、改使用頁面）**必須同步更新本檔**。協議全文見
> `.claude/rules/frontend.md` →「樣式重用紀律（先查再造）」。

「使用頁面」欄位由 `import` 實查（`src/`），非推測。

## Astro 元件（`src/components/`）

| 元件 | 用途 | 關鍵 props | 使用頁面 |
|------|------|-----------|---------|
| `PageContainer` | 頁面內容容器：置中、限寬、標準頁面內距（`mx-auto max-w-6xl px-4 py-8`） | `class?`（追加 class） | about、contact、services、news、news/[slug]、demo/effects、demo/icons |
| `PageTitle` | 頁面主標題：置中大字＋上留白（`mt-8 text-center text-3xl font-bold`） | `as?`（h1/h2，預設 h1）、`class?` | contact、services、news、demo/effects、demo/icons |
| `Breadcrumbs` | 麵包屑（schema.org BreadcrumbList microdata） | `items`（`{title, href?}[]`） | about、contact、services、news、news/[slug]、demo/effects、demo/icons |
| `Icon` | SVG sprite icon（`<use href="/sprite.svg#icon-*">`、currentColor） | `name`、`class?`、`label?` | contact、services、index、demo/icons（另 Header/Footer/GoTop 內部使用） |
| `BaseHead` | `<head>` 共用：meta/SEO/OG/Twitter/字型；非 production 自動 noindex | `title?`、`description?`、`ogImage?`、`ogType?`、`noindex?` | BaseLayout |
| `JsonLd` | 全站結構化資料（Organization + WebSite `@graph`，空欄不輸出） | 無（讀 `src/config/site.ts`） | BaseLayout |
| `Loader` | 進場遮罩，`window load` 後淡出移除；JS 失效由 `<noscript>` 隱藏 | 無 | BaseLayout |
| `Header` | Logo + 主選單（含子選單）+ 手機漢堡選單；捲動收合 | 無（選單資料在元件內） | BaseLayout |
| `Footer` | sitemap 連結 + 聯絡資訊 + 社群 + 版權 | 無（讀 `src/config/site.ts`） | BaseLayout |
| `GoTop` | 回到頂部按鈕：捲動超過一視窗高才顯示 | 無 | BaseLayout |
| `ScrollReveal` | 掃描 `.js-ani`，進入視窗加 `.is-animated`（IntersectionObserver） | 無 | BaseLayout |
| `effects/PinSection` | GSAP ScrollTrigger pin：區塊釘住、內容分步變化 | `steps`（`{title, text}[]`） | demo/effects |
| `effects/HorizontalScroll` | GSAP 橫向捲動：直向捲動驅動橫向位移 | `panels`（`{title, text}[]`） | demo/effects |
| `effects/SplitTextIntro` | GSAP SplitText 逐字進場（stagger） | `text`、`subtext?` | demo/effects |

> `BaseLayout`（`src/layouts/`）為所有頁面的版型入口，組合上表 BaseHead/JsonLd/Loader/Header/Footer/GoTop/ScrollReveal。

## Component class（`src/styles/global.css` 元件層 BEM）

utility 寫起來很痛的東西（複雜偽元素、`@keyframes`、GSAP／JS 狀態 class）才放 global.css，輕量 BEM 命名。狀態 class（`is-*`）由對應元件的 `<script>` 切換。

| Class 群 | 用途 | 狀態切換來源 |
|---------|------|------------|
| `.loader`、`.loader__spinner`、`.is-loaded` | 進場遮罩與轉圈；載入完成淡出 | `Loader.astro` script（加 `.is-loaded`） |
| `.hd`、`.is-collapse`、`.is-scroll-down/up` | Header 捲動收合與方向樣式 | `Header.astro` script |
| `.hd-menu`、`.main-menu`、`.main-menu__*` | 桌機水平選單＋hover 下拉；手機全屏覆蓋 | 桌機純 CSS hover；手機由 `html.is-menu-open`（Header script） |
| `.hd-toggle`、`.hd-toggle__open/close` | 漢堡按鈕開／關 icon 切換 | `html.is-menu-open`（Header script） |
| `.go-top`、`.is-visible` | 回到頂部按鈕顯隱 | `GoTop.astro` script |
| `.js-ani`、`.is-animated` | 通用進場動畫（淡入＋位移） | `ScrollReveal.astro`（IntersectionObserver 加 `.is-animated`） |
| `.fx-split-text .fx-char` | GSAP SplitText 初始可見狀態（保護 LCP） | GSAP 特效元件 `<script>` |
| `.error-page__box`、`.error-page__code` | 404 頁進場與大字號 | CSS `@keyframes`（無 JS） |
| `.u-nocopy` | 防拷貝（opt-in，預設不套用） | 手動加在目標元素上 |

## Section 語意掛鉤（handoff 交接用，無樣式）

handoff 案所有 section 級區塊根元素掛語意 class，供交接後 CSS 單向維護定位（`pnpm check:dup-styles` 會對缺掛鉤的 `<section>` 警告）。目前既有：`home-hero`、`home-services`、`home-news`（index）、`contact-info`（contact）、`fx-demo__end`（demo/effects）、`icon-demo__usage`（demo/icons）。命名沿用 global.css 輕量 BEM 慣例；如需樣式，新增 CSS 時對應即可，不必改後端模板。

命名提醒：hook 名稱避免以 Tailwind utility 字根開頭（如 `content-`、`block-`、`list-`、`fixed-`、`table-`），否則會被 `check-dup-styles` 的啟發式歸類為 utility 而失去掛鉤效力（該 section 仍會被警告）。改用區塊語意前綴，如 `about-content`、`news-list`、`site-header`。
