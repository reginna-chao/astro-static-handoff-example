# Repository Guidelines

- Repo: `astro-static-handoff-starter`
- Language: 繁體中文（台灣）for user-facing content (UI, docs, comments, and ALL assistant/bot replies — chat, PR, and issue comments), English for code identifiers and commit messages.
- In chat replies, file references must be repo-root relative only（example: `src/components/Header.astro:42`）; never absolute paths.

## Project Overview

可重複使用的 **Astro 靜態公司形象官網 starter**，交接優先：預設 build 產物是乾淨、可讀、無框架雜訊的 HTML，後端開發者能直接切進自家 template 引擎（Blade / Razor / Twig…）。品牌相關內容全部是可替換佔位。約九成案子走「切版交後端」（handoff 模式），一成純直接上線案走 opt-in 的 direct 模式。

Key design decisions:
- **交接乾淨度是存在理由**：預設關閉 scoped `<style>`、`client:*` island、View Transitions；資產可預測命名（無 hash）；`compressHTML: false`。由 `scripts/check-handoff.mjs` 在每次 build 後強制驗證。
- **環境變數驅動的防爬**：`PUBLIC_ENV !== 'production'` 自動輸出 noindex + robots Disallow，取代人工換檔。
- **品牌即設定**：站台事實只存在 `src/config/site.ts` 與 `src/styles/global.css` 的 `@theme` token。
- **JS 按頁載入**：GSAP 等特效寫在元件 `<script>`（Vite per-page 打包），絕不全站載。

## Project Structure

```
astro-static-handoff-starter/
├── src/
│   ├── config/site.ts        # 站台/品牌設定（唯一來源）
│   ├── lib/                  # 可測試純函式
│   ├── layouts/BaseLayout.astro
│   ├── components/           # BaseHead/JsonLd/Header/Footer/Loader/GoTop/Breadcrumbs/Icon/ScrollReveal/PageContainer/PageTitle
│   │   └── effects/          # GSAP 特效（PinSection/HorizontalScroll/SplitTextIntro）
│   ├── styles/global.css     # 唯一 CSS 進入點（@theme token + 基礎層 + BEM 元件層）
│   ├── icons/                # SVG sprite 來源（currentColor）
│   ├── content/              # services/works/news（Content Collections）
│   └── pages/                # 每頁一檔（demo/ 交付時可刪）
├── scripts/
│   ├── build-sprite.mjs      # src/icons/ → public/sprite.svg
│   ├── check-handoff.mjs     # 交接乾淨度驗證（build 後自動執行）
│   └── check-dup-styles.mjs  # 樣式重用紀律：跨檔重複 utility + section 語意掛鉤
├── tests/                    # Vitest：unit/（scripts、lib）+ component/（Container API）
├── public/                   # favicon、images/（logo/og-img/touch-icon 佔位）
├── docs/                     # 工程紀錄（chore/）、release-notes/、projects/COMPONENTS.md（元件註冊表）
├── .github/workflows/        # cicd.yml + claude*.yml
├── .claude/                  # agent 編排（見下方）
├── AGENTS.md                 # This file
└── CLAUDE.md                 # → AGENTS.md（symlink）
```

## Tech Stack

| Layer | Technology | Notes |
|-------|-----------|-------|
| Framework | Astro 6（`output: 'static'`）+ TypeScript strict | `build.format: 'file'` → 平面 `.html` |
| Styling | Tailwind CSS v4（`@tailwindcss/vite`） | token 在 `@theme`，無 tailwind.config；禁 scoped style |
| Effects | GSAP（ScrollTrigger / SplitText） | 元件內 `<script>`，非 island |
| Icons | SVG sprite（`<use>`） | `scripts/build-sprite.mjs` 產生 |
| Images | `public/`（結構圖）+ `astro:assets`（內容圖） | 分界依專案性質調整，見 README |
| Tests | Vitest + Astro Container API | 見 `.claude/rules/test.md` |

## Build & Development Commands

- Runtime: Node 22+, pnpm
- Install: `pnpm install`
- Dev: `pnpm dev`（自動先建 sprite）
- Build: `pnpm build`（sprite → astro build → **check-handoff**）
- Preview: `pnpm preview`
- Type check: `pnpm typecheck`（astro check）
- Lint / Format: `pnpm lint` / `pnpm format`
- Tests: `pnpm test`（Vitest）
- Sprite only: `pnpm sprite`；Handoff check only: `pnpm check:handoff`；樣式重用檢查: `pnpm check:dup-styles`
- 手動交付打包: `pnpm zip`（build → dist.zip → git commit；`--no-commit`/`--no-structure` 選項見 `scripts/zip-dist.mjs`）

## 交接乾淨度不變量（highest-priority rules）

1. 禁 scoped `<style>`（`data-astro-cid-*` 汙染）— Tailwind utility + global.css；`<noscript>` 降級樣式須 `is:inline`。
2. 禁 `client:*` island（`<astro-island>` 雜訊）— 元件內 `<script>`。
3. 禁 `<ClientRouter />`（View Transitions）— 僅 `DEPLOY_MODE=direct` 可開。
4. 資產可預測命名（無 hash）— 命名邏輯在 `astro.config.mjs` 的 `handoffAssetNamesPlugin`。
5. HTML 可讀（`compressHTML: false`）、CSS/JS 不 inline。

違反 = build 失敗（check-handoff）。**絕不修改檢查腳本放水**。完整規則：`.claude/rules/frontend.md`。

## 樣式重用紀律（先查再造）

新增 UI 區塊前先查 `docs/projects/COMPONENTS.md`（元件註冊表），相似結構優先重用、差異用 props／modifier 解決；同一份 utility 組合重複第 3 次必抽成 Astro 元件或 `@layer components`（並回頭改前兩處）。`pnpm check:dup-styles` 把關：跨檔 ≥3 處的重複 utility 組合 → build 前失敗，`<section>` 缺語意掛鉤 → 警告；**絕不修改檢查腳本放水**。完整規則：`.claude/rules/frontend.md` →「樣式重用紀律」；元件清單：`docs/projects/COMPONENTS.md`。

## SEO / 效能不變量

head 一律經 `BaseLayout`；noindex/robots 由 `PUBLIC_ENV` 驅動；JSON-LD 欄位來自 `site.ts`（空欄不輸出）；圖片一律 width/height；LCP 不被動畫初始狀態藏住；GSAP 按頁載入；動畫必有 `prefers-reduced-motion` 保護。完整規則：`.claude/rules/seo.md`。

## Testing

| Tool | Scope | Purpose |
|------|-------|---------|
| Vitest | `scripts/`、`src/lib/` | 純函式單元測試（check-handoff 偵測、sprite 解析、compact） |
| Vitest + Astro Container API | `src/components/` | SEO 不變量的元件輸出斷言（noindex、microdata、JSON-LD） |

- Locations: `tests/unit/`、`tests/component/`。E2E（Playwright）刻意不在範圍。
- 新增 `scripts/` 邏輯或 `src/lib/` 函式必附測試；純 markup 元件不強制。
- Run `pnpm test` before pushing; CI gates on it. 完整規則：`.claude/rules/test.md`。

## CI/CD

### 單一 workflow：`.github/workflows/cicd.yml`

| Trigger | Jobs |
|---------|------|
| push main / PR / tag `v*` | `check`（lint → typecheck → test → build 含 check-handoff）→ `ci-success` 聚合閘 |
| push main（check 全綠後） | `deploy-staging`：`PUBLIC_ENV=staging` build → FTP 部署測試站（environment: staging） |
| tag `v*`（check 全綠後） | `deploy-production`：`PUBLIC_ENV=production` build → FTP 部署正式站（environment: production，可設 required reviewers 人工核准）＋ `release`：GitHub Release（讀 `docs/release-notes/v<X.Y.Z>.md` 策展內容 + 折疊 commit 清單，附 dist zip） |

- **Branch protection 的唯一必需檢查設 `ci-success`**，不要設個別 job。
- **FTP secrets（per environment）**：`FTP_SERVER` / `FTP_USERNAME` / `FTP_PASSWORD` / `DEPLOY_PATH`；缺任一 → 部署印警告後**跳過**（不紅燈）— 沒有正式站的專案不設 production secrets 即可。
- 變數：`SITE_URL`（vars）、`FTP_PROTOCOL`（vars，預設 `ftps`；老主機可設 `ftp`）。
- Release 流程：**先 `/bump-ver` 再打 tag**；缺 release notes 檔時 fallback 成自動 commit 清單並印 `::warning::`。
- GitLab 對應：`.gitlab-ci.yml`（build → lftp mirror 部署；同樣憑證防呆；`FTP_INSECURE=true` 才關閉憑證驗證）。

### Claude PR review：`claude-code-review.yml`（PR 開啟時自動審查）+ `claude.yml`（`@claude` 互動）。需 secret `CLAUDE_CODE_OAUTH_TOKEN`；未設時請在 repo settings 停用這兩個 workflow。

## Coding Style

- TypeScript (ESM), strict; no `any`（`unknown` + type guard）。
- `.astro` 元件：`interface Props`；檔案 < 200 行；巢狀 ≤ 3；無巢狀三元。
- Naming: `camelCase` variables/functions, `PascalCase` components/types, `UPPER_SNAKE` constants。
- 樣式：Tailwind utility 優先 → `@theme` token → global.css BEM 元件層。永不 scoped。
- Add brief comments for non-obvious logic only。

## Commit & PR Guidelines

- Commit messages: English, conventional commits（`feat:` `fix:` `docs:` `refactor:` `test:` `chore:`）。
- Group related changes; avoid bundling unrelated refactors。
- Pre-push hook（simple-git-hooks，`pnpm install` 自動掛上）自動跑 `pnpm lint && pnpm typecheck && pnpm test && pnpm build`；`--no-verify` 僅限救火，CI 仍會擋。
- 老框架/第三方直入檔案放 `public/vendor/`（檢查工具全跳過、原樣直出；`.min.*` 已被 check-handoff 豁免）。優先 `pnpm add`。
- Branch fresh from `origin/main`, name `<type>/<short-kebab-slug>`（e.g. `feat/news-pagination`）. Before the first commit, confirm `git log origin/main..HEAD` holds only your own work. Full detail: `.claude/rules/global.md` → "Branch & Worktree Hygiene"。

## Agent Orchestration & Rules Layout (`.claude/`)

All development and design go through a **single skill entry: `/develop`**. It triages intent（CODE vs DESIGN）and dispatches role agents — it never writes code or assets itself.

```
.claude/
├── rules/          # project rules, READ on demand by agents (not auto-magic)
│   ├── global.md       # universal architecture / performance / lifecycle / side-effects
│   ├── frontend.md     # Astro/Tailwind/GSAP conventions + 交接乾淨度不變量
│   ├── seo.md          # SEO/效能不變量
│   └── test.md         # test framework, locations, priorities
├── agents/         # role agents (invisible in the slash menu)
│   ├── coder.md  tester.md  reviewer.md  auditor.md  designer.md
│   └── references/designer/{pencil-mockup,logo,icon,banner}.md
├── hooks/
│   └── block-ps-herestring.js   # PreToolUse guard（見下節）
├── reports/        # retro reports — written by /develop's retro offer, consumed & cleared by /distill
└── skills/         # slash-menu entries
    ├── develop/        # SKILL.md (router) + references/{code-cycle,design,retro}.md
    ├── distill/        # fold retro reports into durable rules, then clear them
    ├── bump-ver/       # release prep（單一 package.json + CHANGELOG + release notes）
    ├── starter-init/   # 用 starter 開新客戶站（換品牌/清痕跡）
    ├── project-init/   # meta：把 .claude 範本適配到不同技術棧的新專案
    └── fable-style-execution/   # 分析-執行紀律（stage map + failable checks）
```

- **本專案單一 frontend scope** — `coder` / `tester` / `reviewer` 不需 scope 參數，一律讀 `global.md` + `frontend.md`（+ 涉及 head/圖片/動畫時 `seo.md`）。The Fix Cycle（CRITICAL auto-fix / SUGGESTION decision）lives in `/develop`, not in the agents。
- `.claude/rules/` is load-bearing because the agents explicitly read it。`.claude/settings.json` / `settings.local.json` are gitignored（personal, per-developer）；`launch.json` 與 `skills/`、`hooks/` 入版控。

### Retro → Distill 自我改善迴圈

- **Retro（產報告）**：每次 `/develop` run 收尾時**問一次**是否做 retrospective（使用者決定，絕不自動跑）。同意後在主 session 依 `develop/references/retro.md` 產出 `.claude/reports/<MMDD_HHMM>.md` — 只寫結論（卡點、改進提案 L#/E#、KPI），**不套用任何提案**。
- **Distill（蒸餾）**：報告累積數份後，由使用者定期呼叫 `/distill` — 彙整所有報告的提案、跨報告重現的教訓優先、逐項由使用者決定採納與否，套用到 `.claude/rules/`、skills、agents、`AGENTS.md` 等 git-tracked 目標，最後清除已消化的報告。報告是揮發性原料，規則檔才是持久產物。

## CLAUDE.md ↔ AGENTS.md（symlink）

`CLAUDE.md` 是指向 `AGENTS.md` 的 git symlink（mode `120000`）。Windows 注意事項：

- clone 前需要：Windows **開發者模式**（或系統管理員）+ `git config core.symlinks true`（全域或 clone 時 `git clone -c core.symlinks=true …`）。
- **退化症狀**：若 `CLAUDE.md` 打開來只有一行 `AGENTS.md` 純文字，代表 symlink 沒還原。修復二選一：
  1. 開啟開發者模式後 `git config core.symlinks true && git checkout -- CLAUDE.md`；
  2. 或直接把 `CLAUDE.md` 內容改成一行 `@AGENTS.md`（Claude Code 原生 import，效果等同）— 但不要把這個改動 commit 回去。

## Local Agent Hooks (optional)

`.claude/hooks/block-ps-herestring.js` is a `PreToolUse` hook that guards a Windows/PowerShell footgun: PowerShell here-string `@'...'@` inside the Bash tool corrupts `git commit -m` / `gh pr create --body` text（bash treats the `@` as literal）. The hook denies any Bash command containing both `@'` and `'@`.

The script is checked in, but `.claude/settings.json` is **gitignored**（personal）. To activate on your machine, add to your local `.claude/settings.json`:

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash",
        "hooks": [
          {
            "type": "command",
            "command": "node \"$CLAUDE_PROJECT_DIR/.claude/hooks/block-ps-herestring.js\"",
            "shell": "bash",
            "timeout": 10
          }
        ]
      }
    ]
  }
}
```

Only relevant when driving an agent from a Windows/PowerShell shell; harmless to skip otherwise。

## Collaboration Notes

- When answering questions, verify in code first; do not guess。
- Bug investigations: read related source code before concluding。
- Do not edit `node_modules`；keep `pnpm-lock.yaml` in sync when changing dependencies。
- 開新客戶站：`/starter-init`。日常開發：`/develop`。出版本：`/bump-ver` → 手動 tag。
