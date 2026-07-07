你是這個新專案的架構者。目標：把既有的舊範本（Pug + gulp 切版範本，本機參考、不入版控）現代化重寫成一個「可重複使用的 Astro 靜態公司形象官網 starter」。基底鎖定 Astro（合約要求，不可改）。這是要拿來開新客戶站的範本，不是一次性網站，品牌相關的東西要做成可替換的佔位。

## 背景前提（理解這些再動手，決策的理由在這）

- **主要用途是「切版交後端」**：約九成案子最終由後端 dev 手動把產出的 HTML 切進他們的 template 引擎（Blade/Razor/Twig）。因此第一優先是**輸出乾淨、可讀、可再套版、無框架雜訊的 HTML**。
- **關鍵矛盾與解法**：Astro 的招牌功能會污染這種交付——scoped <style> 會在元素上注入 data-astro-cid hash 屬性、CSS 綁 hash 選擇器;island（client:\*）會產生 <astro-island> 自訂元素 + runtime JS;View Transitions 會塞腳本。**因此本 starter 預設關閉這三者**，走「約束過的 Astro」，換取乾淨可切版的輸出。那一成純直接上線的案子再 opt-in 加開（見下方）。
- **血統**：舊範本從 2016 沿用至今（GitHub commit 從 2021 才開始，程式更老），是 Pug + gulp 產乾淨 HTML、手動把 JS 切成 main + 各單元用 Rollup 打包、SASS 併單支 css 的「切版交後端」基礎專案。要保留它「乾淨 HTML 交付」的意圖。
- **舊糾結會消失**：你當年手刻 Rollup 切 JS、SASS 打包的痛，改由 Astro 底層的 Vite 自動處理（每個 .astro 的 <script> 自動 per-page code-split/tree-shake），不需再自建打包設定。

## 先讀，不要急著寫

1. 完整讀過舊範本：src/\*.pug（尤其 \_layout.pug 的 head/SEO 區塊與 block 繼承）、src/sass/（7-1 架構）、src/js/modules/（split-text、ui-scroll-trigger、ui-loader、ui-lazyload、ui-header、ui-gotop、ui-sticky-footer、browser-detect）、src/js/stores/window-store、gulp/。
2. 把舊範本的「工具鏈」視為要「淘汰」的對象，不要沿用;但要「保留意圖」（效果與 SEO 語意、以及乾淨 HTML 交付）。
3. **先產出 legacy 稽核清單（然後停下來給我看）**：讀完原始碼後列出所有偵測到的過時技術（jQuery、IE 時代的 browser-detect、normalize、SASS 裡的 photoshop-function/trig 等 helper、`.htaccess`、iconfont 流程…），分兩類：**(A) 可安全淘汰**（例如 IE 偵測、jQuery）與 **(B) 需要我確認**（可能夾帶當年真實業務需求或相容性 hack，例如某些 `.htaccess` 規則）。不要一鍵全刪;A 類直接汰換，B 類等我逐項裁決。這份清單是計畫的一部分，跟檔案樹一起給我。

## 鎖定的技術決策（不要偏離）

- Astro 6（output: 'static'）+ TypeScript
- 套件管理 pnpm，Node 22
- Tailwind CSS v4，用官方 Vite plugin `@tailwindcss/vite`（放在 astro.config 的 vite.plugins;**不要**用已被取代的 `@astrojs/tailwind` 或 tailwind.config.mjs 舊寫法）;設計 token 用 `@theme`。Tailwind utility 留在 markup 是**交接友善**的（class 隨 HTML 交給後端）。
- 特效走 GSAP（免費 MIT）：ScrollTrigger + SplitText。**用 .astro 元件內的 `<script>` 載入（Astro 會 bundle、per-page），不要用 client:\* island 指令**——這樣不會產生 <astro-island> 雜訊，輸出仍可切版。簡單效果（淡入、視差、進度）優先用原生 CSS / View Timeline。
- 圖示用 **SVG sprite**（單一 sprite.svg + `<use href="sprite.svg#icon-name">`）：無 PUA 碼位、無重編排序問題、交接乾淨。淘汰 gulp-iconfont。（astro-icon inline 也可，但 sprite 對後端再套版更乾淨。）
- @astrojs/sitemap、astro:assets（圖片最佳化）
- **View Transitions 預設不啟用**（屬直接上線 opt-in）

## 交接乾淨度不變量（本 starter 的核心紀律，務必遵守）

預設 build 產物必須能被後端手動切版，因此：

- **預設禁用 scoped `<style>`**：一律用 Tailwind utility + 全域 global.css。理由：scoped 會注入 data-astro-cid hash 屬性與 hash 選擇器，污染 markup。
- **預設禁用 island（client:\*）**：互動/特效用元件內 `<script>`（Astro 自動 bundle），不做 hydration island。
- **View Transitions 預設關閉。**
- **資產檔名預設用可預測命名（不做 hash）**：在 astro.config 的 `build.rollupOptions.output` 設定，方便後端引用。
- 產出為完整靜態頁（後端會自行切成 partial，這 OK）。

## 直接上線 opt-in（那一成案子，非預設）

提供一個清楚的開關/文件，讓純直接上線的案子可加開：View Transitions、資產 hash（快取破壞）、更豐富的 client JS。這些必須是 opt-in，且不得成為預設、不得破壞交接乾淨度。README 要寫清楚怎麼開、開了會失去交接乾淨度。

## 現代化對應（把舊的換成新的）

| 舊範本（Pug + gulp）            | Astro 版（新）                                                                                                                                          |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pug + block 繼承                | .astro layout + component;block vars/seo/style/content/script → props + <slot>                                                                          |
| SASS 7-1                        | Tailwind v4 utility 為主 + 少量全域自訂 CSS;\_variables 的 token 轉成 @theme                                                                            |
| gulp css/js task                | Astro/Vite 內建                                                                                                                                         |
| 手刻 Rollup（main + 各單元 js） | 移除;Vite 自動 per-page code-split/tree-shake                                                                                                           |
| gulp images task                | astro:assets（不需 gulp-imagemin）                                                                                                                      |
| gulp-iconfont                   | SVG sprite + <use>                                                                                                                                      |
| jQuery + 自寫特效模組           | GSAP ScrollTrigger/SplitText（元件內 <script>，非 island）;loader/header/gotop/lazyload 用 CSS + 少量原生 JS，lazyload 用 loading="lazy" + astro:assets |
| window-store（pub-sub）         | 移除;matchMedia / ResizeObserver 就地處理                                                                                                               |
| browser-detect（IE 等）         | 移除;改為尊重 prefers-reduced-motion                                                                                                                    |
| dist.zip → FTP                  | Astro build 到 dist/（部署交給 Prompt 2 的 CI，不放 dist.zip）                                                                                          |

## 一定要保留的 SEO 語意（用 Astro 重新實作，不是照抄 Pug）

把 \_layout.pug head 意圖搬成一個 <BaseHead />/<SEO /> 元件 + 一份 site 設定：

- title/description（頁面可覆寫）、canonical
- Open Graph + Twitter card
- JSON-LD：Organization + WebSite（@graph），欄位從 site 設定帶入的佔位
- 測試站防爬：環境變數控制，非正式環境輸出 `<meta name="robots" content="noindex,nofollow">`
- 字型最佳化（preconnect + display=swap）、必要資源 preload
- robots.txt / sitemap（@astrojs/sitemap）
- 語系：lang="zh-Hant-TW"

## 樣式分層約定（取代 SASS 7-1;交接優先 → 不走 scoped）

- **全域層 `src/styles/global.css`（在 BaseLayout import 一次）**：`@import "tailwindcss";` + `@theme { ...token... }`（對應舊 utils/\_variables）+ reset/normalize + body 基礎（對應 layout/\_global、layout/\_font）。
- **主體排版/間距/響應式一律 Tailwind utility 寫在 markup。**
- **自訂 CSS 只留給 utility 寫起來很痛的東西**（複雜 ::before/::after、@keyframes、GSAP 狀態 class、clip-path），放全域樣式層、用輕量 BEM 命名避免碰撞（因為預設不用 scoped）。
- 跨處共用值一律用 `var(--token)` / `@theme`。
- **預設不要用 scoped `<style>`**（見交接乾淨度不變量）。唯一例外：某案子確定純直接上線、且該元件真的需要隔離 CSS 時才可用——絕不出現在預設/交接路徑。

## 特效野心：得獎作品級（要在 starter 裡示範）

在一個 demo 頁做出並示範（都用元件內 <script> 載入 + prefers-reduced-motion 保護）：

1. ScrollTrigger **pin**（區塊釘住、內容分步變化）
2. **橫向捲動**
3. **SplitText 逐字進場**（配 stagger）
   每個特效的 GSAP 寫在該 .astro 的 <script> 內，確保只有引入的頁面載入、且不產生 island 雜訊。

## 內容策略

- 不用 CMS。重複結構內容（服務項目、案例、消息）用 Astro Content Collections + TS schema;純敘述頁（關於我們、聯絡）用 .astro 直接寫。

## 效能與交接護欄

- 圖片一律帶 width/height（防 CLS）;保護 LCP（首屏主元素別被動畫用 opacity:0 卡住）
- GSAP 按頁載入、非全站;ScrollSmoother 若用要註明風險
- 交接乾淨度（見不變量）：不得夾框架 runtime 雜訊、資產可預測命名
- 提供 robots/sitemap;Lighthouse 只當參考

## 工程雜項（現代化）

- ESLint flat config（含 eslint-plugin-astro）、Prettier（prettier-plugin-astro）、.editorconfig、.gitignore;淘汰 SCSS 專用 lint
- package.json scripts：dev / build / preview / lint / format / typecheck
- README.md（繁體中文）：說明這是 starter、交後端與直接上線兩種用法（含 opt-in 開關）、如何換品牌/文案/色票、如何新增頁面與特效元件、如何把 dist/ 交給後端

## 語言與風格

- 使用者可見內容（UI 文案、README、docs、業務性註解）用繁體中文（台灣）;程式識別字、commit message 用英文。
- 檔案引用一律用 repo-root 相對路徑。

## 執行紀律（重要）

1. 先產出**實作計畫 + 建議的檔案樹**（src/layouts、src/components、src/pages、src/styles、src/content、src/icons、astro.config.mjs…）+ **legacy 稽核清單** + **一小段目標 astro.config 草稿**（要能看到交接乾淨度設定：關 scoped 慣例、資產命名、View Transitions 預設關）。
2. **停下來等我確認**，不要一次寫完整包。
3. 我確認後再依計畫建置，過程用 TodoWrite 追進度。
4. 完成後跑 `pnpm install && pnpm build`，**檢查 dist/ 的 HTML 乾淨**（無 data-astro-cid、無 astro-island、無 View Transitions 腳本、資產命名可預測）、`pnpm dev` 可跑，回報產物與任何 warning。

先做第 1 步（讀 + 稽核清單 + 計畫 + config 草稿），然後停。
