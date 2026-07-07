---
name: starter-init
description: 用這個 Astro starter 開新客戶站的初始化流程 — 清理 starter 痕跡、換品牌佔位、設定環境變數、驗證交接乾淨度。凡是使用者提到「開新案」「新客戶站」「初始化專案」「換品牌」「套用 starter」「這個案子要開始了」，或剛把 starter 複製成新專案時，一律使用此 skill，即使使用者沒有明講 starter 三個字。
---

# Starter 初始化（開新客戶站）

把這個 starter 變成一個新客戶案的標準流程。核心原則：**佔位一定要換乾淨、starter 維護痕跡不留、交接乾淨度不變量不可破壞**。

## 0. 先蒐集資訊（缺的問使用者，一次問齊）

| 項目 | 用途 | 沒給時 |
|------|------|--------|
| 專案代號（英文 kebab-case） | package.json `name` | 必問 |
| 品牌/公司名稱（中文） | site.ts、頁面佔位 | 必問 |
| 正式網址 | .env `SITE_URL` | 可先留 example 佔位，README 註記待補 |
| 主色/色票 | global.css `@theme` | 可後補，先留 starter 預設；只給主色時衍生色（如 --color-primary-dark）可推算但要列入待辦請客戶確認 |
| 聯絡資訊（電話/Email/地址/社群連結） | Footer、contact 頁 | 留佔位並列入待補 |
| 主選單/sitemap 結構 | Header、Footer | 沿用 starter 預設四頁，列入待辦確認 |
| 交付模式 | handoff（交後端切版，預設）或 direct（直接上線） | 預設 handoff |

## 1. 清理 starter 痕跡

- 刪除 `docs/chore/`：這是 starter 自己的建置紀錄，對客戶案無意義；`docs/` 因此變空目錄時一併刪除
- `package.json`：改 `name`（專案代號）、`description`
- git 歷史：若此目錄是整包複製而來（`git log` 還是 starter 的歷史或無 commit），先向使用者確認要不要 `git init` 重開；**不要擅自刪 .git**。重開後在初始化完成、驗收通過時建立 initial commit
- `src/content/` 的範例文章（services/works/news）保留當版型參考，開發後期再清

## 2. 換品牌佔位（逐項核對，不要漏）

| 檔案 | 換什麼 |
|------|--------|
| `src/config/site.ts` | 站名、titleSeparator、描述、語系、OG、Organization 全部欄位（沒有的資料留空字串 = 不輸出，不要填假資料） |
| `src/styles/global.css` 的 `@theme` | 色票（--color-primary 等）、字型 token |
| `src/components/BaseHead.astro` | Web Font（預設 Noto Sans TC，換品牌字型時同步改 @theme 的 --font-*） |
| `public/favicon.svg` | 品牌 favicon |
| `public/images/logo.svg` | 品牌 logo（Header 內的文字 logo 佔位也要換） |
| `public/images/og-img.png` | 分享圖 1200×630 |
| `public/images/touch-icon.png` | 180×180 |
| `src/components/Header.astro` | Logo 區塊 + 主選單結構（menu 陣列） |
| `src/components/Footer.astro` | sitemap 連結、聯絡方式、社群連結 |

換完跑一次全域搜尋確認沒有殘留「佔位值」（只抓會實際輸出到 HTML 的預設值，不含「佔位」二字本身——註解與版型示意文案會誤中）：

```bash
grep -rn "專案名稱\|公司名稱\|example.com.tw" src/ public/ --include="*.astro" --include="*.ts" --include="*.css"
```

命中的逐條處理原則：

- **設定值/連結**（site.ts 欄位、mailto/tel/href）→ 必須換掉或清空（留空字串 = 不輸出）
- **程式註解**提到舊佔位名 → 順手更新，讓語意乾淨
- **版型示意文案**（頁面上的「公司標語佔位」等）→ 客戶文案未到時可留，但整批列入完成回報的「待辦」，不要填假資料充數
- 範例 content 檔案（services/works/news）→ 放行，屬版型參考

## 3. 環境設定

```bash
cp .env.example .env
```

- `SITE_URL`：正式網址
- `PUBLIC_ENV=staging`：**開發與測試站一律 staging**（自動 noindex + robots Disallow），只有正式上線的 build 才改 production
- `DEPLOY_MODE`：依交付模式；handoff 案不要動

## 4. 驗收（必跑，貼結果給使用者）

```bash
pnpm install
pnpm build        # 內含 check-handoff：dist 無 data-astro-cid / astro-island / VT 標記、資產無 hash
pnpm typecheck
pnpm lint
```

`pnpm build` 失敗且訊息來自 check-handoff 時，代表交接乾淨度被破壞了 — 回頭找是誰引入了 scoped `<style>` 或 `client:*`，**不要**跳過或修改檢查腳本來讓它過。

**Windows 深路徑坑**：若 build 炸出看不懂的 `ERR_PACKAGE_IMPORT_NOT_DEFINED`（vite / #module-sync-enabled 之類），且專案路徑很深，通常是 pnpm isolated linker 的 `.pnpm` 長 hash 目錄撞到 Windows MAX_PATH 260 限制。解法：`pnpm-workspace.yaml` 加 `nodeLinker: hoisted` 後重裝。注意 pnpm 11 起這類設定寫在 `.npmrc` 會被**沉默忽略**，必須寫進 `pnpm-workspace.yaml`（camelCase）。

## 5. 交接乾淨度不變量（初始化之後的整個開發期都要遵守）

1. 不用 scoped `<style>` — 樣式 = Tailwind utility + `src/styles/global.css`
2. 不用 `client:*` island — 互動寫元件內 `<script>`
3. 不引入 `<ClientRouter />`（View Transitions）— direct 模式才允許
4. 特效元件：GSAP 寫在元件 `<script>`、初始狀態用 GSAP `set()` 不用 CSS `opacity:0`、一律加 `prefers-reduced-motion` 保護
5. 圖片預設慣例：版型結構圖走 `public/`、內容圖走 `astro:assets`（依專案性質調整，見 README「圖片策略」）

## 6. 完成回報格式

```
## 初始化完成：<專案代號>
- 清理：docs/chore/ 已刪、package.json 已改、git <處理方式>
- 品牌：<已換項目>；待補：<缺的素材，如正式 logo / og-img>
- 驗收：build ✓ / typecheck ✓ / lint ✓（附 check-handoff 輸出）
- 待辦：<需要使用者提供或決定的事>
```

其他日常操作（新增頁面、特效、icon、direct 模式細節）不在此 skill 範圍，直接看 README.md 對應章節。
