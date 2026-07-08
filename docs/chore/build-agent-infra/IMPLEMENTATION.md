# Agent 基礎設施 + CI/CD — 實作計畫（待確認）

> 以「agent 範本」（本機參考的 agent 編排範本專案，不入版控、不具名）之 `.claude/` 與 CI/CD 慣例為基底，
> 適配成本專案形態：**Astro 靜態單一套件、交接優先**（非 monorepo、無前後端分離）。
> 「舊範本」仍指 Pug + gulp 切版範本（FTP 部署意圖的來源）。

## 舊範本部署做法（已實讀確認）

- **GitHub**：push main 觸發 → 檢查已 commit 的 dist.zip 存在 → 檢查 FTP 憑證
  （`FTP_SERVER`/`FTP_USERNAME`/`FTP_PASSWORD`/`DEPLOY_PATH`，缺任一 `exit 1`）→ unzip →
  `SamKirkland/FTP-Deploy-Action@v4.3.4` 部署；`DEPLOY_PATH` 預設 `/public_html/project-name/`。
- **GitLab**：單一 deploy stage → 同樣 dist.zip + 憑證防呆 → `lftp mirror -R`，
  含 `set ssl:verify-certificate no`（老虛擬主機自簽憑證相容），only main。
- **本案現代化差異**：
  1. dist.zip 淘汰 → pipeline 內 `astro build` 產 dist/ 直接部署；
  2. 憑證缺失行為由「exit 1 紅燈」改為「**明確警告 + 跳過部署**」— starter 剛開案未設 secrets 時
     main push 不該永遠紅燈；防呆意圖（絕不帶著缺憑證嘗試部署）保留；
  3. lftp 的 `ssl:verify-certificate no` 保留為預設（相容老主機）但加註解說明風險與改法。

---

## 一、.claude/ 檔案樹（新增後）

```
.claude/
├── rules/
│   ├── global.md        # 沿用：語言/git+branch hygiene/架構/效能/side effects/data access/
│   │                    #   Code Modification Workflow；Lifecycle & Resource Cost 改寫為
│   │                    #   靜態站版（CWV、動畫/timer 成本、按頁載入）
│   ├── frontend.md      # 改寫：Astro 6/TS/Tailwind v4/GSAP 慣例 + 【交接乾淨度不變量】
│   ├── seo.md           # 新增：SEO/效能不變量（meta/OG/JSON-LD/canonical/noindex/sitemap/
│   │                    #   圖片 width/height 防 CLS/保護 LCP/GSAP 按頁載入）
│   └── test.md          # 適配：Playwright 關鍵頁 E2E + Vitest 工具函式（見決策 D4）
├── agents/
│   ├── coder.md         # 單一 frontend scope；verify = pnpm typecheck && pnpm lint
│   ├── tester.md        # 適配靜態站測試策略（依 D4 決定 placeholder 或實裝）
│   ├── reviewer.md      # 審查維度改 Astro：正確性/TS/組織/樣式(Tailwind-first)/效能(CWV)/
│   │                    #   a11y/SEO 語意/交接乾淨度
│   ├── auditor.md       # security-auditor 輕量化改寫，7 維度：
│   │                    #   1 secrets 2 deps(pnpm audit) 3 code(XSS/set:html/JSON-LD 注入)
│   │                    #   4 交接乾淨度(掃 dist/: data-astro-cid/astro-island/VT 腳本/hash 資產)
│   │                    #   5 SEO 不變量 6 CWV/效能 7 a11y + pre-publish（佔位殘留）
│   ├── designer.md      # 保留；grounding 換成本專案（src/components、@theme token、sprite）
│   └── references/designer/{pencil-mockup,logo,icon,banner}.md   # 保留原樣
├── hooks/
│   └── block-ps-herestring.js   # 原樣保留；啟用片段寫入 AGENTS.md
└── skills/
    ├── develop/
    │   ├── SKILL.md               # 保留：唯一入口 + CODE/DESIGN 分流 + orchestrator 不寫碼
    │   │                          #   + Stop Block + Fix Cycle（🟢🟡🔴）
    │   └── references/
    │       ├── code-cycle.md      # 簡化：移除 API contract 與 backend/cross-scope phase；
    │       │                      #   verify 改 typecheck+lint，Gate 加 pnpm build（含 check-handoff）
    │       └── design.md          # 沿用（非互動 dispatch 詮釋規則不變）
    ├── project-init/SKILL.md      # 保留 meta-skill；template base 描述改為本骨架
    ├── bump-ver/SKILL.md          # 適配輕量版（見決策 D5）
    ├── starter-init/SKILL.md      # 既有，不動
    └── fable-style-execution/     # 既有，不動
```

**rules 對應說明**：範本的 `backend.md` 移除；`security-ux-invariants.md` 的角色由
「frontend.md 交接乾淨度不變量 + seo.md」承接（本專案的『不變量』就是交接與 SEO）。

## 二、CI/CD 檔案清單

```
.github/workflows/
├── ci.yml                    # push(main)+PR：install(--frozen-lockfile) → lint → typecheck
│                             #   → build（內含 sprite + check-handoff，交接不變量在 CI 免費把關）
│                             #   → ci-success 聚合 job（branch protection 唯一必需檢查）
│                             #   Node 22 / pnpm/action-setup / checkout@v5 / concurrency group
├── cd.yml                    # FTP 部署（觸發方式見決策 D1）：
│                             #   check-secrets job：FTP_SERVER/FTP_USERNAME/FTP_PASSWORD/
│                             #   DEPLOY_PATH 缺任一 → 明確警告並跳過（改良自舊範本 exit 1）
│                             #   → build（PUBLIC_ENV 依環境）→ SamKirkland/FTP-Deploy-Action
│                             #   （沿用舊範本 action，升版）部署 dist/；DEPLOY_PATH 保留預設值慣例
├── claude-code-review.yml    # 選配（決策 D2）：PR 開啟時 Claude 審查，維度含交接乾淨度
└── claude.yml                # 選配（決策 D2）：@claude 互動
.gitlab-ci.yml                # 對應鏡像：stages build→deploy；node:22 + corepack pnpm；
                              #   build 產 dist/ artifact；deploy 用 lftp mirror -R dist/（同樣憑證防呆）
CONTRIBUTING.md               # 繁中：環境、分支/commit 慣例、/develop 流程、CI gate 說明
CHANGELOG.md                  # 初始 v1.0.0
AGENTS.md                     # 全新撰寫（見下）
CLAUDE.md                     # 指向 AGENTS.md（形式見決策 D3）
README.md                     # 增補：CI/CD 章節 + agent 編排（.claude/）指引段落
```

**現代化重點**：不再 commit `dist.zip`；pipeline 內 `astro build` 產 dist/ 再部署。
`pnpm build` 本身已含 check-handoff，CI 的 build step 同時就是交接乾淨度 gate。

## 三、「範本 → 本專案」適配對照表

| 範本檔案 | 動作 | 說明 |
|---|---|---|
| AGENTS.md | **改寫** | 專案概述（Astro 6 靜態 starter、交接優先）、技術棧、目錄結構、指令、交接乾淨度不變量、SEO/效能不變量、commit/PR 慣例、語言政策、.claude/ 佈局、hooks 啟用片段 |
| CLAUDE.md（symlink） | **適配** | 見決策 D3 |
| rules/global.md | **沿用+局部改寫** | Lifecycle & Resource Cost 改為靜態站語境（無 Workers 免費額度議題 → 改 CWV、timer/動畫成本、visibility-gate）；其餘照搬 |
| rules/frontend.md | **改寫** | React/Extension → Astro 元件慣例 + Tailwind-first + GSAP 元件內 script + sprite + astro:assets + **交接不變量（禁 scoped/island/VT、可預測命名、輸出無框架雜訊）** |
| rules/backend.md | **移除** | 無後端 |
| rules/security-ux-invariants.md | **改承接** | 由 frontend.md 不變量 + 新 seo.md 取代 |
| rules/test.md | **適配** | Playwright 關鍵頁 E2E/視覺 + Vitest 工具函式；依 D4 定 placeholder 深度 |
| agents/coder.md | **改寫** | 單一 frontend scope（移除 scope map 的 backend 列）；讀 global+frontend+seo；verify `pnpm typecheck && pnpm lint`；Hard boundary 加「不得引入 scoped style/client:*/ClientRouter」 |
| agents/tester.md | **適配** | 靜態站測試 stack；測試未實裝前的行為依 D4 |
| agents/reviewer.md | **改寫** | 技術維度換成 Astro/Tailwind/GSAP/a11y/SEO/交接乾淨度；砍 backend 維度 |
| agents/security-auditor.md | **改寫→auditor.md** | 8 維度換成上節 7 維度；保留「只報可利用的」“adversarial 自我驗證”“mode: changed” 核心原則 |
| agents/designer.md + references | **沿用** | 專案 grounding 換掉（元件位置、@theme、sprite、繁中 UI 文案）；references 四份原樣 |
| skills/develop/SKILL.md | **沿用+微調** | 分流/硬規則/Stop 紀律照搬；scope 表縮成單一 frontend；dispatch 表 security-auditor→auditor |
| skills/develop/references/code-cycle.md | **簡化改寫** | 移除 Phase 2（API contract）與 Phase 5（cross-scope）；Phase 3 verify 加 `pnpm build`（=check-handoff gate）；Phase 7 掃描改 auditor（含交接乾淨度掃 dist/） |
| skills/develop/references/design.md | **沿用** | 僅換專案路徑 |
| skills/project-init/SKILL.md | **適配** | template base 描述改為「Astro 靜態單一 scope、交接優先」骨架 |
| skills/bump-ver/SKILL.md | **適配輕量** | 5 檔同步 → 單一 package.json；CHANGELOG + release notes 慣例保留；見 D5 |
| hooks/block-ps-herestring.js | **原樣保留** | Windows 11 開發環境相關 |
| .github/workflows/cicd.yml | **拆分改寫** | 多套件 path-filter 架構 → 單套件 ci.yml + cd.yml；保留 ci-success 聚合閘、tag 觸發 release 概念、Node22/pnpm/concurrency 慣例 |
| claude-code-review.yml / claude.yml | **選配適配** | paths 改 src/** scripts/**；審查維度含交接乾淨度；見 D2 |

## 四、需決策的點

| # | 問題 | 選項 | TL 建議 |
|---|------|------|---------|
| D1 | CD 觸發時機 | A) main push → 測試站 FTP（`PUBLIC_ENV=staging`，自帶 noindex）＋ v* tag → 正式站 FTP（`production`，secrets 分組，選配啟用）；B) 只做 tag 部署 | 🟢 **A**：貼合「切版交後端」日常 — 測試站隨 main 更新給客戶看，正式站 FTP 只有 direct 案用得到（沒設 secrets 就自動跳過） |
| D2 | Claude PR review workflows | 加 / 不加（需 `CLAUDE_CODE_OAUTH_TOKEN` secret；沒設時觸發會失敗，需在 README 註明） | 🟢 **加**：範本已把成本陷阱（synchronize 重跑、NITPICK 洪水）都修過了，直接受益 |
| D3 | CLAUDE.md 形式 | a) symlink（Windows 需 developer mode + core.symlinks，跨機不穩）；b) 複本 + 同步提醒；c) 檔案內容只寫 `@AGENTS.md`（Claude Code 原生 import） | 🟢 **c**：一行 import，無同步問題、無 Windows symlink 風險 |
| D4 | 測試設施 | a) 本輪就裝 Playwright+Vitest 並寫初始測試；b) test.md 寫完整策略但標 placeholder，tester agent 註明「未實裝前 verify=build+check-handoff+人工」 | 🟡 **b**：本輪範圍已大，測試設施值得獨立一輪做完整（含 CI E2E job） |
| D5 | bump-ver | a) 適配輕量版（bump package.json + CHANGELOG + release notes 檔，配合 tag release）；b) 延後 | 🟢 **a**：輕量版工作量小，且 D1 選 A 時 tag 部署直接用得上 |

## 五、建置階段（確認後執行）

| 階段 | 內容 | 檢核 |
|------|------|------|
| 1 | rules/（global 改寫 + frontend + seo + test） | 檔案齊、無參考專案名稱（grep） |
| 2 | agents/（coder/tester/reviewer/auditor/designer + references） | 同上；scope/指令與本專案一致 |
| 3 | skills/（develop + code-cycle/design + project-init + bump-ver） | 同上；dispatch 表與 agents 對齊 |
| 4 | AGENTS.md + CLAUDE.md + hooks 啟用文件 | `@AGENTS.md` import 生效（D3=c 時） |
| 5 | ci.yml + cd.yml + .gitlab-ci.yml | `actionlint`（若可用）或 YAML 解析檢查；本機 `pnpm lint && pnpm typecheck && pnpm build` 全綠 |
| 6 | 選配 workflows（依 D2）+ CONTRIBUTING + CHANGELOG + README 增補 | grep 名稱掃描 + build 全綠 |
| 7 | 總驗收：全 repo 禁名掃描、lint/typecheck/build、回報新增檔案清單 | 全綠 + 清單 |
