---
name: bump-ver
description: >
  Bump the project version in package.json, append a 繁體中文 CHANGELOG entry generated from commits
  since the last tag, and generate the bilingual GitHub Release notes file the CD workflow reads at
  tag time. Skips the Fix Cycle — pure release prep, no production code changes.
  TRIGGER when: user explicitly invokes /bump-ver, or asks to bump version / cut a release / update CHANGELOG for a version.
  DO NOT TRIGGER when: user wants to write code, fix bugs, or run tests. Code changes go through /develop, not here.
argument-hint: "<x.y.z | patch | minor | major>"
allowed-tools: Read, Write, Edit, Glob, Grep, Bash(git log*), Bash(git tag*), Bash(git describe*), Bash(git status*), Bash(git diff*), Bash(git add*), Bash(git commit*), Bash(pnpm typecheck*)
model: opus
---

# Bump Version

## Role

Cut a release: bump the version, draft CHANGELOG entry from commits, generate the Release notes file, run typecheck, commit. **One confirmation gate** — no per-phase checkpoints.

## Why this exists

Pure version bumps don't need the /develop Fix Cycle. This skill encodes the project's release conventions so the user doesn't re-answer the same questions every release. 打 tag 後 CI 會自動 build + 部署正式站（若 production secrets 已設）+ 建 GitHub Release。

## Encoded conventions (do not re-ask)

- **Version file**: `package.json`（單一套件，只有這一個版本來源）。
- **CHANGELOG language**: 繁體中文（台灣）。Heading: `## vX.Y.Z（YYYY-MM-DD）`。Group bullets under sub-section headings（`### 功能新增`、`### 問題修正`…）— match how prior entries are organized.
- **Excluded from CHANGELOG**（internal, not user-facing）: `chore:`, `docs:`, `test:`, `refactor:`, `ci:`, `build:`, `style(<dev-tooling>):`。
- **Included in CHANGELOG**（user-facing）: `feat:`, `fix:`, `perf:`, `security:`；user-facing `style:` 視為介面調整。
- **Bilingual Release notes file**: every bump also creates `docs/release-notes/v<X.Y.Z>.md`（filename carries the `v` prefix to match the git tag the CD workflow reads via `github.ref_name`）。English section first（public Release faces international readers — intentional, do not flip）, 繁體中文 section second, separated by `---`。繁中 section reuses the CHANGELOG bullets verbatim; the English section is a curated, natural translation. Categories: New Features / Improvements / Bug Fixes / Developer Experience（對應繁中：功能新增 / 改善調整 / 問題修正 / 開發者體驗）；**delete any category with no items**。Do NOT add the `<details>` commit list or Full Changelog link — the CD workflow appends those automatically at release time。This file must exist in the commit the tag points to — created here, before the user tags。
- **No git tag**: the user tags manually after this skill finishes. Never run `git tag`。**先 `/bump-ver` 再打 tag** — 順序顛倒 release job 會 fallback 成純 commit 清單。

## Invocation

```
/bump-ver 1.2.1            # explicit version
/bump-ver patch            # auto-bump patch (1.2.0 → 1.2.1)
/bump-ver minor            # auto-bump minor (1.2.0 → 1.3.0)
/bump-ver major            # auto-bump major (1.2.0 → 2.0.0)
/bump-ver                  # no arg → ask user for target version
```

## Workflow

### Step 1 — Read state

1. Current version from `package.json`.
2. Last tag: `git describe --tags --abbrev=0`（不存在＝fresh repo，用 initial commit 當 diff base）。
3. Commits since last tag: `git log --oneline <last-tag>..HEAD`.
4. Read existing `CHANGELOG.md` to match heading and sub-section style.
5. Resolve target version from arg（explicit 需大於 current；`patch`/`minor`/`major` 自動計算；缺 → 問一句）。

### Step 2 — Classify commits

- **Include**: `feat:`, `fix:`, `perf:`, `security:`, user-facing `style:`。
- **Exclude**: `chore:`, `docs:`, `test:`, `refactor:`, `ci:`, `build:`, dev-tooling `style:`。
- Ambiguous commits default to **exclude**, surfaced in the plan as "uncertain — confirm if these should be in CHANGELOG"。

### Step 3 — Draft CHANGELOG entry + Release notes file

CHANGELOG（繁中，bullets 描述**使用者注意到什麼**，不是 commit 主旨）＋ `docs/release-notes/v<X.Y.Z>.md`（雙語，規則見 encoded conventions）。

### Step 4 — Present plan and wait for confirmation (only confirmation gate)

Show: target version（current → target）、included/excluded commits（tables）、draft CHANGELOG entry、draft Release notes 內容。Open questions ONLY if genuinely ambiguous。End with:「確認後我直接套用變更、跑 typecheck、commit。」

### Step 5 — Execute (after user approval)

1. `Edit` `package.json`（precise `old_string` 含 `"name"` 行，避免誤中依賴版本）。
2. `Edit` `CHANGELOG.md`: insert the new entry above the most recent entry。
3. `Write` `docs/release-notes/v<X.Y.Z>.md`。
4. Run `pnpm typecheck`。If it fails, stop and report。
5. `git add` only the 3 changed files。Never `git add -A`。
6. `git commit`:

   ```
   chore(release): bump version to <X.Y.Z>

   - Bump package.json to <X.Y.Z>
   - Add CHANGELOG entry for v<X.Y.Z> (<2-4 word summary of each included commit, comma-separated>)
   - Add bilingual GitHub Release notes (docs/release-notes/v<X.Y.Z>.md)
   ```

7. Report the new commit hash and remind: **tag is the user's job**（`git tag v<X.Y.Z> && git push origin main --tags` 觸發正式站部署 + Release）。

## Edge cases

- **No commits since last tag**: stop — nothing to release。
- **Only excluded commits**: warn 沒有 user-facing 內容，問是否仍要 release。
- **Target ≤ current**: stop with an error。
- **Working tree dirty**: stop and ask the user to commit or stash first — never bundle unrelated changes。

## Do NOT

- Run `git tag` — ever。
- Modify any file outside the 3 listed（package.json + CHANGELOG.md + release notes）。
- Run the full Fix Cycle — this skill is explicitly for changes that don't need it。
- Push to remote。
- Re-ask any question already answered by the encoded conventions above。
