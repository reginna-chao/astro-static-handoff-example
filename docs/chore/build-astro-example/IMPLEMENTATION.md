# Astro 靜態官網 Starter — 實作計畫（第 1 步交付）

> 本文件為建置前的計畫產出：legacy 稽核清單、建議檔案樹、astro.config 草稿、建置階段規劃。
> 文中「舊範本」指本 starter 要現代化取代的既有 Pug + gulp 切版範本（僅供參考，不沿用）。

---

## 一、Legacy 稽核清單

依實際讀過舊範本原始碼（Pug 模板、SASS 7-1、JS 模組、建置任務）整理。
**A 類 = 可安全淘汰（直接汰換，不需裁決）；B 類 = 需逐項確認（可能夾帶真實業務需求）。**

### A 類：可安全淘汰

| #   | 項目                                            | 舊範本位置                                                                                                                                 | 淘汰理由 / 新做法                                                                                                                         |
| --- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| A1  | jQuery 3.7.1                                    | `src/js/static/jquery-3.7.1.min.js`（layout 中預設已註解）                                                                                 | 僅備而不用；新專案原生 JS + GSAP                                                                                                          |
| A2  | 舊瀏覽器偵測 + 導向                             | `src/js/modules/browser-detect.js`（ua-parser-js、IE/舊版 Chrome 偵測、導向 browser.html、html 加 browser/os class）                       | IE 已終止支援；改尊重 `prefers-reduced-motion`、`@supports`。CSS 依 browserslist 由建置層處理                                             |
| A3  | ES5 轉譯鏈                                      | `.babelrc`、core-js polyfill（`es6.set` 等）、`@babel/*`、browserslist 舊策略                                                              | Vite 預設 target 已足夠；不再轉 ES5                                                                                                       |
| A4  | normalize.css v3（2015）                        | `src/sass/vendor/_normalize.scss`                                                                                                          | Tailwind v4 內建 preflight                                                                                                                |
| A5  | SASS 數學/PS 換算 helper                        | `src/sass/vendor/_trig.scss`、`_photoshop-function.scss`（三角函數、PS 陰影/字距換算，含已棄用的 `/` 除法）                                | 原生 CSS 已有 `sin()`/`cos()`/`calc()`；PS 設計稿換算已無流程需求。不搬                                                                   |
| A6  | Iconfont 全流程                                 | `gulp/tasks/iconfont.js`、`src/images/font_svg/`、`src/sass/vendor/font/`（SVG→eot/ttf/woff/woff2 + PUA 碼位 + underscore 模板 + demo 頁） | 改 SVG sprite + `<use>`：無 PUA、無重編排序問題、交接乾淨                                                                                 |
| A7  | 手刻 JS 打包                                    | gulp + Rollup IIFE、`main`/`lib-main`/各頁 `index.js` 手動分檔、uglify、手寫 sourcemap 流程                                                | Astro/Vite 自動 per-page code-split、tree-shake                                                                                           |
| A8  | 圖片壓縮流程                                    | `gulp-imagemin`/mozjpeg/pngquant、背景壓縮 task                                                                                            | `astro:assets` 內建最佳化                                                                                                                 |
| A9  | BrowserSync + Docker 開發環境                   | `gulp/server.js`、`Dockerfile`、`docker-compose.yml`（容器只為了跑 gulp + BrowserSync）                                                    | `astro dev` 內建 HMR；容器化屬部署議題（後續 CI prompt 處理）                                                                             |
| A10 | window-store（pub-sub 視窗狀態）                | `src/js/stores/window-store.js`                                                                                                            | 移除；`matchMedia`/`ResizeObserver` 就地處理                                                                                              |
| A11 | 手寫 scroll trigger / throttle / isInViewport   | `src/js/modules/ui-scroll-trigger.js`、`utils/_fn.js`                                                                                      | `IntersectionObserver` 或 GSAP ScrollTrigger                                                                                              |
| A12 | XHR inline SVG（含 IE XDomainRequest fallback） | `src/js/modules/fetch-svg.js`                                                                                                              | SVG sprite 直接取代                                                                                                                       |
| A13 | Lazyload 套件流程                               | `src/js/modules/ui-lazyload.js` + `vendor/lazyload.min.js`（`.lazy` + `data-src` 慣例）                                                    | 原生 `loading="lazy"` + `astro:assets`（自動 width/height 防 CLS）                                                                        |
| A14 | 手寫逐字拆 span                                 | `src/js/modules/split-text.js`                                                                                                             | GSAP SplitText（現為 MIT 免費）                                                                                                           |
| A15 | Bootstrap 5 全量                                | `src/sass/vendor/_bootstrap.scss`（全元件 import）、`src/js/vendor/bootstrap.js`（全 JS 模組）、@popperjs                                  | **確認：main 分支完全不引入 Bootstrap**（不裝套件、不留 vendor 檔）。Tailwind v4 utility；互動元件用原生 `<dialog>`/`<details>` + 少量 JS |
| A16 | underscore                                      | 僅 iconfont 模板引擎使用                                                                                                                   | 隨 A6 淘汰                                                                                                                                |
| A17 | SCSS lint 生態                                  | stylelint + `stylelint-config-standard-scss` 等                                                                                            | 無 SCSS 可 lint；CSS 品質由 Prettier + 少量全域 CSS 紀律取代                                                                              |
| A18 | 舊瀏覽器 CSS hack                               | 手寫 `-webkit-box`/`-ms-flex`（404 頁 inline CSS）、`-khtml-user-select`、`.ie` 選擇器、`x-ua-compatible ie=edge` meta、`.no-js` class     | 現代寫法；前綴由建置層依 browserslist 處理                                                                                                |
| A19 | pre-commit（套件）                              | package.json `pre-commit`                                                                                                                  | starter 預設不綁 git hook，README 註明可自行加 lint-staged                                                                                |
| A20 | gulp 全家桶                                     | `gulpfile.js`、`gulp/`（plumber/cached/notify/debug/gulp-if/...）                                                                          | 整條工具鏈由 Astro/Vite 取代（保留「乾淨 HTML 交付」意圖，見不變量）                                                                      |

### B 類：需你逐項裁決（預設處理方式如「建議」欄，未確認前不動工相關項）

| #   | 項目                                                     | 舊範本現況                                                                             | 疑慮（為何不敢直接刪）                                                      | 建議                                                                                                                                      |
| --- | -------------------------------------------------------- | -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| B1  | `.htaccess`（404 導向）                                  | `src/.htaccess`：`ErrorDocument 404 /error.html`                                       | Apache 專屬；代表過去部署目標是 Apache 主機，客戶端可能仍是                 | 預設不放；README 記載「Apache 部署時自行加回 `public/.htaccess`」。Astro 產 `404.html`，多數主機（含 Apache 可設定、Netlify/Nginx）可對應 |
| B2  | 測試站防爬流程                                           | `robots.txt` 寫死 Disallow all + head 內手動 noindex meta，靠「上線前人工刪除」        | 人工流程易忘（舊範本註解自己也在提醒）；但團隊可能已有習慣                  | 改環境變數驅動：非 production 自動輸出 noindex meta + Disallow robots.txt，production 自動切正常版。取代人工流程                          |
| B3  | 舊瀏覽器提示頁                                           | `browser.html`（偵測後導向的「請升級瀏覽器」頁）                                       | 偵測邏輯是 A2 要刪的，但「提示頁」本身可能是某些客戶合約要求                | 預設不做；若有客戶要求再以純靜態頁 + `<script nomodule>` 提示的極簡方式補                                                                 |
| B4  | viewport `maximum-scale=3.0`                             | `_layout.pug`                                                                          | 限制縮放不利無障礙；但可能是當年防 iOS 表單聚焦自動縮放的刻意設定           | 改標準 `width=device-width, initial-scale=1`；iOS 聚焦縮放用 `font-size >= 16px` 解                                                       |
| B5  | `format-detection: telephone=no`                         | `_layout.pug`                                                                          | 公司官網常「希望」電話可點；此設定會全域關掉自動偵測                        | 保留（可控性高，要點擊的電話明確寫 `tel:` 連結），但列出讓你知道                                                                          |
| B6  | JSON-LD `WebSite.potentialAction`（SearchAction 搜尋框） | `_layout.pug` @graph 內                                                                | 形象官網多半沒有站內搜尋，留著是無效結構化資料                              | 預設拿掉 SearchAction，保留 Organization + WebSite；site 設定留開關                                                                       |
| B7  | 全域 Loader API `window.pageLoading()/pageLoaded()`      | `ui-loader.js` 掛在 window 供頁面/後端呼叫                                             | 後端切版後的程式可能依賴這兩個全域函式名                                    | 預設做 CSS-first loader（`load` 事件後淡出）；若後端需要程式化控制，保留同名全域 API 作相容層——**請確認是否需要**                         |
| B8  | 防拷貝措施                                               | `img { pointer-events: none }`（全域）、`.no-selection`、反選變色、`_rule--nocopy.png` | 明顯是客戶「防右鍵存圖」需求的痕跡，但全域 pointer-events:none 傷 UX/無障礙 | 預設不搬全域版；做成 opt-in class（`.u-nocopy`）+ README 說明                                                                             |
| B9  | 雜項資產                                                 | `1x1.gif`、`touch-icon.png`、`og-img.png`、favicon                                     | 佔位圖尺寸規格（OG 1200×630 等）是有效知識；1x1.gif 用途成謎                | og/touch-icon/favicon 以佔位檔搬入並在 README 記規格；`1x1.gif` 不搬                                                                      |
| B10 | Icon 一覽 demo 頁                                        | iconfont 流程會產 icon demo HTML（給設計/PM 對照）                                     | sprite 化後這頁會消失，但「看得到全部 icon」對協作有價值                    | 建議保留此功能：starter 內做 `/demo/icons` 頁列出 sprite 內所有 icon（build 產物中可刪）                                                  |
| B11 | 產品頁 SEO 模板（Product JSON-LD + og:product）          | `_example-pd.pug`（完整的商品結構化資料範本）                                          | 形象官網不一定有商品頁，但這份範本是可重用知識                              | 不做成預設頁；轉為 README/註解範例或 `SEO` 元件的可選 props，需要時開                                                                     |

---

## 二、建議檔案樹

```
.
├── astro.config.mjs
├── package.json                  # scripts: dev / build / preview / lint / format / typecheck / check:handoff
├── tsconfig.json
├── eslint.config.js              # flat config + eslint-plugin-astro
├── .prettierrc.mjs               # + prettier-plugin-astro
├── .editorconfig
├── .gitignore
├── .env.example                  # SITE_URL / PUBLIC_ENV=staging|production / DEPLOY_MODE=handoff|direct
├── README.md                     # 繁中：兩種用法（交後端/直接上線 opt-in）、換品牌、加頁面、交付 dist/
├── public/
│   ├── favicon.svg
│   ├── images/
│   │   ├── og-img.png            # 佔位 1200×630
│   │   └── touch-icon.png        # 佔位 180×180
│   └── sprite.svg                # 由 scripts/build-sprite.mjs 從 src/icons/ 產生
├── scripts/
│   ├── build-sprite.mjs          # 組 SVG sprite（<symbol> 合併，無外部相依）
│   └── check-handoff.mjs         # 驗 dist/：無 data-astro-cid / astro-island / VT 腳本、資產命名可預測
└── src/
    ├── config/
    │   └── site.ts               # 站名、網址、預設 SEO、Organization JSON-LD 佔位欄位
    ├── layouts/
    │   └── BaseLayout.astro      # html lang=zh-Hant-TW、import global.css、Header/Footer、<slot />
    ├── components/
    │   ├── BaseHead.astro        # title/desc/canonical/OG/Twitter/noindex(env)/字型 preconnect
    │   ├── JsonLd.astro          # Organization + WebSite @graph（欄位吃 site.ts）
    │   ├── Header.astro          # 含選單開合、滾動收合（元件內 <script>）
    │   ├── Footer.astro
    │   ├── Loader.astro          # CSS-first 進場 loader
    │   ├── GoTop.astro           # scrollTo smooth（元件內 <script>）
    │   ├── Breadcrumbs.astro     # schema.org BreadcrumbList microdata（保留舊範本語意）
    │   ├── Icon.astro            # <svg><use href="/sprite.svg#name"> 包裝
    │   └── effects/
    │       ├── PinSection.astro        # GSAP ScrollTrigger pin（元件內 <script>）
    │       ├── HorizontalScroll.astro  # 橫向捲動
    │       └── SplitTextIntro.astro    # SplitText 逐字進場 + stagger
    ├── styles/
    │   └── global.css            # @import "tailwindcss" + @theme token + 少量 BEM 自訂層
    ├── icons/                    # 單顆 SVG 原始檔（sprite 來源）
    ├── content.config.ts         # Content Collections schema（services / works / news）
    ├── content/
    │   ├── services/
    │   ├── works/
    │   └── news/
    └── pages/
        ├── index.astro
        ├── about.astro           # 純敘述頁直接寫
        ├── contact.astro
        ├── services/index.astro
        ├── news/index.astro
        ├── news/[slug].astro
        ├── demo/effects.astro    # 三個特效示範（pin / 橫向 / SplitText）
        ├── demo/icons.astro      # icon 一覽（B10，待確認）
        ├── 404.astro
        └── robots.txt.ts         # 依 PUBLIC_ENV 動態產出（B2，待確認）
```

## 三、astro.config.mjs 草稿

```js
// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// 交付模式：handoff（預設，交後端切版）| direct（直接上線 opt-in）
const isDirect = process.env.DEPLOY_MODE === 'direct';

export default defineConfig({
  site: process.env.SITE_URL ?? 'https://example.com.tw',
  output: 'static',

  // 【交接乾淨度】輸出可讀 HTML（等同舊範本 pretty 輸出），後端才好切版
  compressHTML: false,

  // 【交接乾淨度】View Transitions 預設不啟用：
  // 不引入 <ClientRouter />，此為慣例約束，direct 模式才允許在 BaseLayout 開啟
  integrations: [sitemap()],

  build: {
    format: 'file', // about.astro -> /about.html（平面檔名，後端好對應）
    inlineStylesheets: 'never', // CSS 一律獨立檔案，不 inline 進 HTML
    assets: 'assets',
  },

  vite: {
    plugins: [tailwindcss()],
    build: {
      rollupOptions: {
        output: isDirect
          ? {} // direct 模式：交還 Vite 預設 hash 命名（快取破壞）
          : {
              // 【交接乾淨度】可預測資產命名（不做 hash）
              entryFileNames: 'assets/js/[name].js',
              chunkFileNames: 'assets/js/chunk-[name].js',
              assetFileNames: 'assets/[ext]/[name][extname]',
            },
      },
    },
  },
});
```

另外兩條「config 管不到、靠慣例 + 檢查腳本守住」的不變量：

- **禁 scoped `<style>`**：範本內不出現；`scripts/check-handoff.mjs` build 後掃 `dist/` 確認無 `data-astro-cid-*`。
- **禁 `client:*` island**：特效一律元件內 `<script>`；檢查腳本掃 `dist/` 確認無 `<astro-island>` 與 island runtime。

## 四、建置階段規劃（確認後執行）

| 階段 | 內容                                                                                                                           | 可失敗檢核                                                        |
| ---- | ------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| 1    | 專案骨架：package.json（pnpm/Node 22/Astro 6/TS）、astro.config、tsconfig、ESLint flat + Prettier、.editorconfig、.env.example | `pnpm install` + `pnpm astro check` 通過                          |
| 2    | global.css（@theme token 對應舊 `_variables`）+ BaseLayout + BaseHead + JsonLd + site.ts                                       | `pnpm build` 產出 head 含完整 SEO；staging 模式含 noindex         |
| 3    | Header / Footer / Loader / GoTop / Breadcrumbs / Icon + sprite 產生腳本                                                        | build 後 sprite.svg 存在、`<use>` 引用正確                        |
| 4    | Content Collections（services/works/news schema）+ 全部頁面                                                                    | `astro check` + build 全頁成功                                    |
| 5    | 特效示範頁：pin、橫向捲動、SplitText 逐字（皆元件內 `<script>` + `prefers-reduced-motion` 保護）                               | dist 無 astro-island；JS 僅該頁載入                               |
| 6    | robots.txt.ts + sitemap + direct 模式 opt-in 文件化                                                                            | 兩種 DEPLOY_MODE build 皆成功且行為正確                           |
| 7    | README + check-handoff 腳本 + 最終驗收                                                                                         | `pnpm build && node scripts/check-handoff.mjs` 全綠；回報 warning |

## 五、風險備註

- **Astro 6 為合約鎖定版本**：建置時以當下最新 stable 的 Astro 6.x 安裝；若 API 與計畫細節有出入（如 content collections 設定檔位置），以官方文件為準，偏差會回報。
- **資產不做 hash 的代價**：瀏覽器快取需靠後端/主機策略處理（交接情境本來就由後端接手，屬預期取捨）；同名資產有覆蓋風險，命名慣例會在 README 約定。
- **`astro:assets` 產出的圖片**檔名預設含 hash 且進 `assets/`，與「可預測命名」不變量部分衝突——starter 提供的**預設慣例**是：版型結構圖（logo、icon、裝飾圖）放 `public/`（原名直出），內容圖走 `astro:assets`。此分界**依專案性質調整**（每個案子可能不同），README 以獨立章節說明兩條路徑的取捨與改法，不做死規則。
