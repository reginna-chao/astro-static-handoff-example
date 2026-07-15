# /develop Reference: CODE Development Lifecycle

The full development lifecycle for a code change in this single-scope Astro static project. You (the `/develop` orchestrator) run every phase in THIS session and hold every user gate yourself — dispatch the `coder` / `tester` / `reviewer` / `auditor` agents via the Agent tool. See `SKILL.md` §1–§3 for hard rules, stop discipline, and the dispatch quick-reference.

## Phase 0: Branch Preflight (before any code)

Guarantee the change lands on its own clean branch off `origin/main`. Do this once, up front — silently if already clean, otherwise fix it before Phase 1.

1. `git fetch origin`.
2. **Base:** unless the user named a base branch or asked to continue an existing branch, base the task on `origin/main`.
3. **Isolation check:** run `git log --oneline origin/main..HEAD`. If it is non-empty — the current worktree/branch already carries unrelated commits — do NOT commit on top. Cut a fresh branch: `git checkout -b <type>/<slug> origin/main`.
4. **Name it meaningfully:** `<type>/<short-kebab-slug>`（e.g. `feat/news-pagination`）. Never keep an opaque auto-generated worktree name.
5. Re-confirm the isolation check is empty before Phase 1. See `.claude/rules/global.md` → "Branch & Worktree Hygiene".

## Phase 1: Requirements Analysis (collaborative — iterate until confirmed)

1. Read the requirement carefully.
2. Read `README.md`（starter 用法/慣例）與相關頁面/元件原始碼 for context.
3. Break the requirement into work-items（本專案單一 frontend scope，不需 scope 標記；但標出**檔案群**讓後續 dispatch 不重疊）。
4. **Proactively identify gaps and risks** — present these to the user:
   - **Assumptions** you are making.
   - **Missing / ambiguous**: 內容的空/長/缺欄位狀態、RWD 斷點行為、無 JS 降級、與現有元件的重疊。
   - **交接乾淨度風險**（會不會誘發 scoped style / island / 資產命名破壞）。
   - **SEO 風險**（`.claude/rules/seo.md`：head/noindex/JSON-LD/sitemap 連動）。
   - **CWV 風險**（新圖片的尺寸標註、動畫是否藏 LCP、JS 是否會全站載入）。
   - **Open questions** needing the user's decision.
5. **Mockup gate (optional).** If the feature introduces a new page / section / overlay or significantly reshapes one, offer to dispatch the `designer` agent for a Pencil mockup before coding（user decides; skip for string/styling/internal changes）. On yes, dispatch `designer` with `request` + `context`, relay its screenshot + annotations, iterate to approval, then continue.
6. Present the full analysis. **Wait for user confirmation before proceeding.**

## Phase 2: Development

1. Dispatch **`coder`** with `requirements`, `files`.
2. After the coder returns, run `pnpm typecheck && pnpm lint`.（NOT the full test suite yet — new behavior isn't test-covered.）
3. **Verify-before-test gate [STOP — manual verification].** Before any test is written, present:
   - a concise summary of what the coder changed（files + behavior + affected pages）,
   - how the user can verify it（哪一頁、看什麼、點什麼；必要時 `pnpm dev`）,

   then ask the user to confirm it's correct OR point out fixes. **Rationale:** writing tests against unconfirmed behavior forces repeated rewrites. End with the Stop Block.
   - Fixes needed → dispatch `coder` to fix, re-run typecheck/lint, re-present this gate.
   - Confirmed correct → proceed to step 4.
4. **Test-value triage.** 依 `.claude/rules/test.md` 優先順序判斷：scripts/`src/lib/` 邏輯或 SEO 不變量相關 → dispatch **`tester`**（`target`, `change_summary` + diff）；純 markup/樣式變更 → 記錄「low test value, skipped」並說明，不硬寫測試。
5. Run full verify: `pnpm typecheck && pnpm lint && pnpm test && pnpm check:dup-styles`.

**Gate — all must pass before Phase 3:** coder done + user-confirmed; tester done（或記錄 skip 理由）; typecheck/lint/test green; **`pnpm check:dup-styles` green**（跨檔重複 utility 組合 → 失敗；section 缺語意掛鉤 → 警告）— 發現重複時 dispatch `coder` 重構為 Astro 元件或 `@layer components`（進 Fix Cycle 處理，不是僅回報），**絕不改檢查腳本放水**；**`pnpm build` green**（含 sprite + check-handoff — 這是交接乾淨度的硬閘）。check-handoff 失敗 → dispatch `coder` 修**來源**（絕不改檢查腳本），re-run。

## Phase 3: Review + Fix Cycle

Dispatch **`reviewer`**（`target` = changed files, `business_logic`）. Then repeat **Review → Fix → Re-review** until clean. Maintain a running **Fix Cycle Log** of every CRITICAL auto-fixed and every SUGGESTION accepted/skipped — present it each round and on exit.

Findings are **always tables**, never free-form bullets（write "None." in a single row when empty）. **All tables ≤ 4 columns** for narrow terminals.

### 3.1 Present Findings

**CRITICAL**（pass through reviewer verbatim, no TL column — auto-fixed in 3.2）:

| # | Location | Issue / Impact | Suggested Fix |
| --- | --- | --- | --- |
| C1 | `file:line` | <issue><br>**Impact**: <impact> | ... |

**SUGGESTION**（pass through verbatim; add the rightmost **TL 建議 / 原因** column — colored circle + Chinese label + one-line reason）:

| # | Location & Issue | Suggested Fix | TL 建議 / 原因 |
| --- | --- | --- | --- |
| S1 | `file:42` — <issue> | <fix> | 🟢 **建議修**<br><reason> |
| S2 | `file:88` — <issue> | <fix> | 🟡 **建議修小細節**<br><reason> |
| S3 | `file:120` — <issue> | <fix> | 🔴 **建議跳過**<br><reason> |

**TL Recommendation legend**（use exactly these three — no variants）:

| Label | Use when |
| --- | --- |
| 🟢 **建議修** | Low risk, clear benefit — bugs、交接/SEO 不變量、CWV 結構問題、a11y 缺陷 |
| 🟡 **建議修小細節** | Optional quality lift — naming、註解、輕微一致性 |
| 🔴 **建議跳過** | YAGNI — boilerplate、premature abstraction、風格偏好、out-of-scope |

The TL Recommendation is **your professional judgment** — the "原因" line lets the user confidently override. Be honest: many SUGGESTIONs are safe to skip. While classifying, flag any **special technical decision**（a choice between equally-reasonable options）for the 3.3 Decision Prompt.

### 3.2 Handle CRITICAL (do NOT ask the user)

1. Merge + dedupe all CRITICAL findings.
2. Assign fixes immediately: production-code issues → `coder`; test-code issues → `tester`.
3. Run full verify（typecheck/lint/test）.
4. Re-review **only the files changed by fixes** via `reviewer`.
5. Append to the Fix Cycle Log and present the round's Auto-Fix Log（≤ 4 cols）:

   ```
   ## Round N — 自動修復的 CRITICAL
   | # | Finding @ Location | Fixed by | Verification |
   |---|---|---|---|
   | C1 | <issue> @ `file:42` | coder | ✅ typecheck/lint/test |
   ```
6. Return to 3.1 with the new results.

### 3.3 Handle SUGGESTION (requires user approval)

When no CRITICAL remain and SUGGESTIONs exist:
1. Present the classified table + a **TL 建議 summary + Decision Prompt**:
   ```
   ## TL 建議
   🟢 建議修：S1, S3（<一句話理由>）
   🟡 建議修小細節：S5
   🔴 建議跳過：S2, S4（YAGNI）

   ## 請您決策
   [若有特殊技術抉擇，列為前面的問題]
   1. <技術抉擇問題…>
   2. 採用 TL 建議（修 S1, S3, S5）？／自選清單？／全部跳過直接出報告？
   ```
2. **Wait for the user.** End with the Stop Block.
3. On approval: dispatch `coder`/`tester` for the selected rows only → verify → re-review only changed files → back to 3.1.
4. On skip-all: proceed to Phase 4.

### 3.4 Exit + Summary

Exit when **no CRITICAL remain AND no user-requested SUGGESTION fixes remain**. Present the consolidated **Fix Cycle 總結**（all tables ≤ 4 cols）: 已自動修復的 CRITICAL / 已採用的 SUGGESTION / 已跳過的 SUGGESTION. End with a one-paragraph prose summary.

## Phase 4: Complete

1. Re-present the Fix Cycle 總結.
2. List changed files + final verification status（typecheck/lint/test/build+check-handoff）.
3. End with a single **prose headline paragraph** consolidating the outcome.
4. `git add` changed files.
5. Ask the user about committing.（Commit is ALWAYS an explicit user question — never auto-run.）

## Phase 5: Audit

Run **once** after the whole feature is complete（all sub-tasks done）, not per sub-task.
1. Pick scope(s) from all changed files since the feature began:
   - `<head>`/meta/JSON-LD/robots/sitemap 相關 → `seo`；圖片/動畫/script 載入 → `perf`；`scripts/` 或 `astro.config.mjs` → `handoff` + `code`；deps changed → `deps`；CI/`.env*` → `secrets`；多面向 → `full`。
   - **任何變更都至少包含 `handoff`** — 交接乾淨度是本專案的存在理由。
2. Dispatch **`auditor`** with that scope（set）plus `mode: changed` and `base_ref: origin/main`.（Use `mode: repo` only for a deliberate periodic full audit.）
3. Present findings alongside the final summary.
4. **CRITICAL** → flag with remediation; recommend fixing before merge（user acknowledgement required）. **WARNING** → report, non-blocking.

This phase auto-starts（no confirmation to begin）, but CRITICAL findings require user acknowledgement.

## Phase 6: Retro Offer (once, at run end)

After the audit report (and any commit decision), ask ONCE whether to run a retrospective of this run — e.g.「要為這次 run 做一份 retrospective 報告嗎？（產出 `.claude/reports/`，供日後 /distill 蒸餾）」. Declined → drop it silently, never re-offer this run, NEVER auto-run.

Accepted → `Read` `references/retro.md` and follow it **in this session** (it needs the full conversation history). The report goes to `.claude/reports/<MMDD_HHMM>.md` and may ride along in the feature commit or a follow-up `chore(retro)` commit — ask which. The retro writes conclusions only; it never applies proposals (that is `/distill`'s job).
