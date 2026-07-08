# 貢獻指南

本專案的完整開發慣例在 [AGENTS.md](AGENTS.md)（`CLAUDE.md` 為其 symlink）；此檔是給人看的精簡入口。

## 環境

- Node 22+、pnpm（`corepack enable` 即可）
- Windows 開發者請注意：clone 前先 `git config core.symlinks true` 並開啟開發者模式，否則 `CLAUDE.md` symlink 會退化（修復方式見 AGENTS.md「CLAUDE.md ↔ AGENTS.md」一節）

```bash
pnpm install
pnpm dev          # 開發（自動先建 icon sprite）
```

## 開發流程

1. **分支**：從 `origin/main` 開新分支，命名 `<type>/<short-kebab-slug>`（如 `feat/news-pagination`）
2. **開發**：使用 Claude Code 時，一律走 `/develop` 單一入口（會自動跑 coder → 驗證 → tester → review → Fix Cycle → audit 完整生命週期）
3. **推送前檢查（pre-push hook 自動執行）**：

   ```bash
   pnpm lint && pnpm typecheck && pnpm test && pnpm build
   ```

   `pnpm install` 時 simple-git-hooks 會自動掛上 pre-push hook，push 前自動跑上面四項；緊急情況 `git push --no-verify` 可跳過（CI 仍會擋）。
   `pnpm build` 內含 **check-handoff 交接乾淨度驗證** — 這是本專案的硬底線，失敗時請修來源，**絕不修改檢查腳本放水**。
   老框架/第三方直入檔案放 `public/vendor/`（檢查工具全跳過，見 `public/vendor/README.md`）。
4. **Commit**：英文、conventional commits（`feat:` `fix:` `docs:` `refactor:` `test:` `chore:`）
5. **PR**：開啟後 Claude 會自動審查（CRITICAL 才擋 merge）；要求再審在留言 tag `@claude`

## 不可違反的紀律

- **交接乾淨度不變量**（`.claude/rules/frontend.md`）：禁 scoped `<style>`、禁 `client:*`、禁 `<ClientRouter />`、資產可預測命名、HTML 可讀
- **SEO 不變量**（`.claude/rules/seo.md`）：head 經 BaseLayout、noindex 由 `PUBLIC_ENV` 驅動、圖片帶尺寸、LCP 不被動畫藏住
- **測試**（`.claude/rules/test.md`）：新增 `scripts/` 邏輯或 `src/lib/` 函式必附測試

## 出版本

```bash
/bump-ver patch|minor|major   # 更新 package.json + CHANGELOG + release notes 並 commit
git tag v<X.Y.Z> && git push origin main --tags
```

打 tag 後 CI 自動：production build → 正式站 FTP 部署（有設 secrets 才會執行，且可設人工核准）→ GitHub Release（附 dist zip）。

## CI/CD 一覽

| 觸發 | 行為 |
|------|------|
| push main / PR | `check`（lint→typecheck→test→build+check-handoff）→ `ci-success` |
| push main | 測試站 FTP 部署（staging，自帶 noindex；secrets 未設則跳過） |
| tag `v*` | 正式站 FTP 部署 + GitHub Release |

Branch protection 請只設 `ci-success` 為必需檢查。Secrets/vars 清單見 AGENTS.md「CI/CD」一節。
