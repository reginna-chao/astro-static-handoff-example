# Astro 靜態官網 Starter（交接優先）

可重複使用的公司形象官網 starter。核心目標：**輸出乾淨、可讀、無框架雜訊的 HTML**，讓後端開發者能直接把產物切進自家 template 引擎（Blade / Razor / Twig…）。品牌相關內容全部做成可替換的佔位。

## 兩種用法

| 模式                 | 適用                   | 差異                                                                                        |
| -------------------- | ---------------------- | ------------------------------------------------------------------------------------------- |
| **handoff（預設）**  | 切版交後端（多數案子） | HTML 可讀不壓縮、資產可預測命名（無 hash）、無 island / View Transitions、CSS/JS 皆獨立檔案 |
| **direct（opt-in）** | 純直接上線             | 資產 hash（快取破壞）、允許 View Transitions 與更豐富的 client JS，**失去交接乾淨度**       |

切換方式：環境變數 `DEPLOY_MODE=direct`（見下方環境變數）。

## 快速開始

需求：Node 22+、pnpm。

```bash
pnpm install
pnpm dev        # 開發（自動先產 icon sprite）
pnpm build      # 建置 + 自動驗證交接乾淨度
pnpm preview    # 預覽 dist/
```

其他指令：

```bash
pnpm lint            # ESLint
pnpm format          # Prettier
pnpm typecheck       # astro check
pnpm sprite          # 手動重建 public/sprite.svg
pnpm check:handoff   # 手動驗證 dist/ 交接乾淨度
pnpm check:dup-styles # 樣式重用檢查（跨檔重複 utility + section 語意掛鉤）
```

## 環境變數（.env，參考 .env.example）

| 變數          | 值                              | 說明                                                                                                    |
| ------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `SITE_URL`    | 網址                            | 正式網址（canonical / OG / sitemap）                                                                    |
| `PUBLIC_ENV`  | `staging`（預設）/ `production` | **非 production 自動輸出 noindex meta + robots.txt Disallow**，正式上線改 production 即可，不需人工換檔 |
| `DEPLOY_MODE` | `handoff`（預設）/ `direct`     | 交付模式，見上表                                                                                        |

## 交接乾淨度不變量（handoff 模式的紀律）

預設 build 產物必須能被後端手動切版，因此本 starter：

1. **不使用 scoped `<style>`** — 樣式一律 Tailwind utility（寫在 markup，class 隨 HTML 交接）+ `src/styles/global.css`。scoped 會在元素注入 `data-astro-cid-*` 雜訊。
2. **不使用 `client:*` island** — 互動/特效寫在元件內 `<script>`（Vite 自動 per-page 打包、tree-shake），不產生 `<astro-island>`。
3. **View Transitions 預設關閉** — 不引入 `<ClientRouter />`。
4. **資產可預測命名** — `assets/css/BaseLayout.css`（全站單支 CSS）、`assets/js/元件名.js`，無 hash。
5. **HTML 可讀** — `compressHTML: false`，縮排完整。

以上由 `scripts/check-handoff.mjs` 在每次 `pnpm build` 後自動驗證，違反即 build 失敗。

### 樣式重用紀律（先查再造）

交接優先的專案裡，同一串 utility 在多頁手抄 = 把設計決策散落各頁，後端每處都要各自維護。因此本 starter 有一套「先查再造」協議：

- **先查再造**：新增任何 UI 區塊前，先讀 `docs/projects/COMPONENTS.md`（元件註冊表）；結構相似就重用既有元件，差異用 props 或 modifier class 解決，確定無可重用才建新元件並回頭更新註冊表。
- **三次規則**：同一份 utility 組合出現第 3 次 → 抽成 Astro 元件或 `@layer components`（抽象優先序：Astro 元件 > `@layer components` > 重複 utility）。
- **section 語意掛鉤**：所有 section 級區塊根元素掛語意 class（可無樣式），交接後 CSS 要 override 只需改 class，不必動後端模板。

由 `scripts/check-dup-styles.mjs`（`pnpm check:dup-styles`）把關：正規化後相同、≥ 4 tokens、跨 ≥ 2 檔且出現 ≥ 3 處的重複 utility 組合 → **失敗**；`<section>` 缺語意掛鉤 → **警告**。

### 把 dist/ 交給後端

手動交付最快的方式：

```bash
pnpm zip    # 重新 build（含 check-handoff）→ 壓成 dist.zip → git add + commit
```

選項：`node scripts/zip-dist.mjs --no-commit`（只壓不 commit）、`--no-structure`（zip 內不留 dist/ 外層）。
CI 的 tag release 也會自動附上 production build 的 zip，兩條路擇一即可。

`pnpm build` 後整包 `dist/` 交付即可：

- 每頁一個平面 HTML（`about.html`、`news/xxx.html`），後端自行切成 partial
- CSS 單支：`assets/css/BaseLayout.css`
- JS 依元件拆分：`assets/js/*.js`（頁面各自引用需要的檔案，`<script type="module">`）
- 圖示：`sprite.svg`（`<use href="/sprite.svg#icon-名稱">`）
- 圖片：`images/`（原名直出）

## 直接上線 opt-in（direct 模式）

```bash
DEPLOY_MODE=direct pnpm build
```

- 資產改回 hash 命名（快取破壞），check-handoff 自動跳過
- 要啟用 View Transitions：在 `src/layouts/BaseLayout.astro` 的 `<head>` 加入
  `import { ClientRouter } from 'astro:transitions';` 與 `<ClientRouter />`
- **注意：開啟後產物不再適合切版交接**，僅限確定直接上線的案子

## 如何換品牌

1. `src/config/site.ts` — 站名、描述、語系、OG、JSON-LD（Organization）欄位
2. `src/styles/global.css` 的 `@theme` — 色票、字型、間距 token
3. `src/components/BaseHead.astro` — Web Font（預設 Noto Sans TC，preconnect + display=swap）
4. 資產佔位：`public/favicon.svg`、`public/images/logo.svg`、`public/images/og-img.png`（1200×630）、`public/images/touch-icon.png`（180×180）
5. `src/components/Header.astro` / `Footer.astro` — 選單與頁尾連結

## 如何新增頁面

- **純敘述頁**（關於、聯絡）：直接在 `src/pages/` 新增 `.astro`，套 `BaseLayout`
- **重複結構內容**（服務、案例、消息）：在 `src/content/` 對應 collection 加 Markdown，schema 見 `src/content.config.ts`
- 產出路徑：`build.format: 'file'` → `xxx.astro` 對應 `/xxx.html`

## 如何新增特效元件

參考 `src/components/effects/`（示範頁 `/demo/effects.html`）：

1. 元件內用 `<script>` 載入 GSAP（**不要用 `client:*`**），Vite 會自動只在引用該元件的頁面打包
2. 初始/隱藏狀態由 GSAP `set()` 控制，**不要用 CSS `opacity: 0`** 卡住首屏內容（保護 LCP、JS 失效時內容仍可見）
3. 一律加 `prefers-reduced-motion` 保護
4. 簡單效果（淡入、視差、進度）優先用原生 CSS / View Timeline，`.js-ani` + `ScrollReveal` 已內建進場動畫
5. ScrollSmoother 若要用請注意：它會改變捲動容器結構與原生捲動行為，交接後後端整合成本高，handoff 案避免使用

## 圖片策略（依專案性質調整）

預設慣例：

| 類型                           | 放哪裡                                    | 結果                                         |
| ------------------------------ | ----------------------------------------- | -------------------------------------------- |
| 版型結構圖（logo、icon、裝飾） | `public/images/`                          | 原名直出，路徑可預測                         |
| 內容圖（文章、案例照片）       | `src/` 內用 `astro:assets`（`<Image />`） | 自動最佳化 + 寬高（防 CLS），**檔名帶 hash** |

- 交接為主、後端要接手圖片路徑的案子：全部走 `public/`，寬高手動標
- 直接上線、想要自動最佳化的案子：內容圖走 `astro:assets`
- 所有 `<img>` 一律帶 width/height 防 CLS；非首屏圖加 `loading="lazy"`

## 老框架/第三方直入檔案（vendor/）

需要引入舊框架（Bootstrap、Foundation、jQuery plugin…）時：

- **優先 `pnpm add`** — `node_modules` 天然被所有檢查工具忽略，且有版本管理
- **直入檔案放 `public/vendor/`** — lint/typecheck/prettier 全部跳過、build 原樣直出到 `dist/vendor/`（路徑可預測）、`.min.*` 命名已被 check-handoff 豁免。引用方式見 `public/vendor/README.md`
- 少數要進打包流程的舊模組可放 `src/vendor/`（同樣被檢查工具忽略）

## Git hooks（推送前自動檢查）

`pnpm install` 會自動裝好 pre-push hook（simple-git-hooks）：push 前自動跑
`pnpm lint && pnpm typecheck && pnpm test && pnpm build`，紅的推不出去。
緊急跳過：`git push --no-verify`（CI 仍會擋，僅限救火）。

## Icon 管理

1. 把單色 SVG（使用 `currentColor`）丟進 `src/icons/`
2. `pnpm dev` / `pnpm build` 會自動產生 `public/sprite.svg`
3. 頁面用 `<Icon name="檔名" class="size-5" />`，一覽表見 `/demo/icons.html`

## 專案結構

```
src/
├── config/site.ts        # 站台設定（品牌佔位）
├── layouts/BaseLayout.astro
├── components/            # BaseHead / JsonLd / Header / Footer / Loader / GoTop / Breadcrumbs / Icon / PageContainer / PageTitle
│   └── effects/           # GSAP 特效元件（pin / 橫向捲動 / SplitText）
├── styles/global.css      # 唯一 CSS 進入點（@theme token + 少量 BEM）
├── icons/                 # SVG icon 原始檔（→ sprite）
├── content/               # services / works / news（Markdown + schema）
└── pages/                 # 頁面（demo/ 交付時可整包刪除）
scripts/
├── build-sprite.mjs       # 合併 icon sprite
├── check-handoff.mjs      # 交接乾淨度驗證（build 後自動執行）
└── check-dup-styles.mjs   # 樣式重用檢查（跨檔重複 utility + section 語意掛鉤）
docs/projects/COMPONENTS.md  # 元件註冊表（「先查再造」查找對象）
```

## 測試

```bash
pnpm test    # Vitest：scripts 邏輯 + src/lib 純函式 + SEO 不變量元件斷言
```

測試策略與優先順序見 `.claude/rules/test.md`。E2E 刻意不在範圍（無 API 串接；build 產物由 check-handoff 把關）。

## CI/CD 與部署

單一 workflow（`.github/workflows/cicd.yml`）：

| 觸發 | 行為 |
|------|------|
| push main / PR / tag | `check`（lint → typecheck → test → build 含 check-handoff）→ `ci-success` 聚合閘 |
| push main | **測試站** FTP 部署（`PUBLIC_ENV=staging`，自帶 noindex） |
| tag `v*` | **正式站** FTP 部署（`production`，可設人工核准）+ GitHub Release（附 dist zip） |

設定方式：

1. Repo Settings → Environments 建 `staging`（與選配的 `production`），各自設 secrets：`FTP_SERVER` / `FTP_USERNAME` / `FTP_PASSWORD` / `DEPLOY_PATH`
2. Repo vars：`SITE_URL`（正式網址）、`FTP_PROTOCOL`（預設 `ftps`，老主機設 `ftp`）
3. **secrets 未設 → 部署自動跳過（不紅燈）** — 純交接、沒有主機的案子什麼都不用設
4. Branch protection 的必需檢查只設 `ci-success`
5. 出版本：`/bump-ver` → `git tag v<X.Y.Z>` → push tags（順序不能反，Release 讀 `docs/release-notes/`）

GitLab 對應：`.gitlab-ci.yml`（同樣的 staging/production 邏輯，lftp 部署；`FTP_INSECURE=true` 才關閉憑證驗證）。

Claude PR 自動審查：`claude-code-review.yml` + `claude.yml`，需 secret `CLAUDE_CODE_OAUTH_TOKEN`（未設請停用這兩個 workflow）。

## Agent 開發（Claude Code）

本 repo 內建 agent 編排（`.claude/`）：日常開發一律走 **`/develop`** 單一入口（自動跑 coder → 驗證 → tester → review → Fix Cycle → audit）；開新客戶站用 **`/starter-init`**；出版本用 **`/bump-ver`**。完整說明見 [AGENTS.md](AGENTS.md)。

## 部署備註

- Apache 主機需要 404 導向時，自行在 `public/` 加 `.htaccess`：`ErrorDocument 404 /404.html`
- `robots.txt` 為動態產生（`src/pages/robots.txt.ts`），依 `PUBLIC_ENV` 切換，**不要**在 `public/` 再放一份
- sitemap 由 `@astrojs/sitemap` 產生（`sitemap-index.xml`）
- 主機支援 SSH 時，rsync over SSH 是比 FTP 更快且接近原子性的替代方案（自行替換 deploy job 的部署 step）
