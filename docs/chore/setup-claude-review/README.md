# 啟用 Claude 自動 PR 審查 — 設定說明

本專案已內建 Claude Code 的 PR 自動審查 workflow,workflow 檔案已包含在 `.github/workflows/` 中:

- `claude-code-review.yml` — PR 開啟 / 標記 ready / 重新開啟時,自動進行程式碼審查
- `claude.yml` — 在留言中 tag `@claude` 時,按需觸發(例如修正後請求重新審查)

因為 yml 已經在 repo 裡,**你不需要執行 `/install-github-app`**(那會另外產生重複的 workflow 檔)。你只需要在自己的 repo 完成下方三項設定,讓 workflow 具備執行所需的身分與憑證。

---

## 需要完成的三件事

| # | 項目 | 作用 |
|---|------|------|
| 1 | 安裝 Claude GitHub App | 給 Claude 一個能在 PR 上留言的身分 |
| 2 | 設定 `CLAUDE_CODE_OAUTH_TOKEN` secret | 讓 workflow 認證到你的 Claude 帳號 |
| 3 | 設定 Workflow 權限為 Read and write | 讓 workflow 能寫入 PR(貼審查留言) |

> 這三件事彼此獨立,順序不拘。fork / clone 本專案時,yml 會一起帶過來,但 App、secret、權限這三項**不會**跟著 repo 走,每個使用者都要在自己的 repo 各做一次。

---

## Step 1 — 安裝 Claude GitHub App

前往 **https://github.com/apps/claude**,安裝並授權給你的 repo。

> 沒有安裝 App,workflow 即使跑起來、Claude 也審查完了,貼留言那一步仍會因為沒有身分而失敗。

## Step 2 — 設定 `CLAUDE_CODE_OAUTH_TOKEN`

### 2-1 產生 token

在本機(需已安裝 Claude Code CLI)執行:

```bash
claude setup-token
```

完成瀏覽器授權後,token 會印在終端機上(以 `sk-ant-oat01-` 開頭)。

> - token 只顯示這一次,請立即複製保存(建議存進密碼管理器)。
> - 使用哪個 Claude 帳號登入 Claude Code,token 就綁定該帳號的用量。
> - token 效期一年,到期需重新執行此指令。

### 2-2 存為 repo secret

**用網頁**:repo → `Settings` → `Secrets and variables` → `Actions` → `New repository secret`
- Name: `CLAUDE_CODE_OAUTH_TOKEN`
- Value: 貼上剛才的 token

**或用 GitHub CLI**:

```bash
gh secret set CLAUDE_CODE_OAUTH_TOKEN
# 貼上 token 後按 Enter
```

> secret 名稱必須**完全等於** `CLAUDE_CODE_OAUTH_TOKEN`,workflow 就是讀這個名稱。
> 請勿另外設定 `ANTHROPIC_API_KEY`——若存在,它會優先於 OAuth token 並改以 API 計費。

## Step 3 — 設定 Workflow 權限

前往 repo 的 `Settings` → `Actions` → `General` → `Workflow permissions`:

- 選擇 **Read and write permissions**

> workflow 內已宣告 `pull-requests: write`,但 repo 層級的預設權限也需為 Read and write,Claude 才能貼出 inline 審查留言。
> 下方「Allow GitHub Actions to create and approve pull requests」不需勾選。

---

## 驗證設定

三項都完成後,開一個測試 PR 確認運作:

1. 建立測試分支,修改一個位於審查範圍內的檔案。本專案的審查範圍(`paths:`)為:
   - `src/**`
   - `scripts/**`
   - `astro.config.mjs`
2. 推送並開啟 PR。
3. 到 repo 的 **Actions** 分頁,確認 `Claude Code Review` workflow 被觸發並成功。
4. 回到 PR,確認 Claude 貼出審查留言(開頭為 `✅ APPROVE` 或 `🛑 REQUEST CHANGES`)。

> 注意:本專案的自動審查只在 `opened` / `ready_for_review` / `reopened` 時觸發,**不含 `synchronize`**——後續推送不會重跑完整審查。修正後若要重新審查,請在 PR 留言 tag `@claude`。
> 草稿(draft)PR 會被略過,標記為 ready 後才會觸發。

---

## 本專案 workflow 重點

無需修改即可使用,但了解這些行為有助於理解審查結果:

- **模型**:`claude-opus-4-8`(在 `env.CLAUDE_MODEL` 定義,審查留言結尾會標示)
- **審查五面向**:交接乾淨度(最高優先)、SEO 不變量、設計與可讀性、效能、可測試性
- **嚴重度分級**:
  - `CRITICAL` — 必修,且**只有 CRITICAL 會阻擋合併**,以 inline comment 標示
  - `WARNING` — 建議,作者可自行斟酌
  - `NITPICK` — 選擇性,集中在單一段落、不以 inline comment 呈現
- **結論**:每次審查開頭為 `✅ APPROVE`(無 CRITICAL)或 `🛑 REQUEST CHANGES`(有 CRITICAL)
- **不會修改檔案**:`--allowedTools` 刻意不含 `Write` / `Edit`,且 job 權限為 `contents: read`,Claude 只會審查與留言,不會更動任何程式碼

---

## 疑難排解

**workflow 沒被觸發**
確認 PR 有動到 `paths:` 範圍內的檔案(`src/**`、`scripts/**`、`astro.config.mjs`),且 PR 非草稿狀態。

**`Reached maximum number of turns`**
大型重構 PR 可能耗盡回合上限。可調高 `claude-code-review.yml` 中的 `--max-turns`(預設 35)。

**Claude 沒有貼出留言 / 貼留言失敗**
依序確認:Claude GitHub App 已授權給 repo(Step 1)、Workflow permissions 為 Read and write(Step 3)。

**`Workflow validation failed... identical content to the default branch`**
這是 GitHub 的安全機制:在 PR 分支內修改 workflow 檔會與預設分支不一致而被擋。workflow 的修改需先合併進 `main`;測試審查時請開「修改程式碼」的 PR,不要在 PR 內改 workflow 檔。

---

## 若要停用審查

未設定 `CLAUDE_CODE_OAUTH_TOKEN` 時,建議到 repo 的 **Actions** 分頁停用 `Claude Code Review` 與 `Claude Code` 兩個 workflow,避免 PR 觸發到會失敗的 run。
