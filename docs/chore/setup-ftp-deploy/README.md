# 啟用 FTP 自動部署（CD）— 設定說明

本專案的 CI/CD 已內建 FTP 部署流程，workflow / pipeline 檔案都在 repo 裡：

- GitHub：`.github/workflows/cicd.yml`（SamKirkland/FTP-Deploy-Action，增量同步）
- GitLab：`.gitlab-ci.yml`（lftp `mirror -R`）

兩邊行為一致，**你只需要在平台上填入 FTP 憑證**，不用改任何檔案：

| 觸發 | 部署目標 | build 環境 |
|------|----------|-----------|
| push `main` | 測試站（staging） | `PUBLIC_ENV=staging`（自帶 noindex + robots Disallow） |
| 打 tag `v*` | 正式站（production） | `PUBLIC_ENV=production`（可被收錄） |

> **缺憑證不會紅燈**：任一 FTP 變數未設定時，deploy job 印警告後直接跳過。剛開案還沒有主機、或沒有正式站的專案，不設定即可，CI 照常全綠。

---

## GitHub 設定

### 1. 建立 Environments 並填 secrets

repo → `Settings` → `Environments` → 建立 `staging` 與 `production` 兩個 environment（名稱必須完全一致），各自加入 4 個 **Environment secrets**：

| Secret | 內容 |
|--------|------|
| `FTP_SERVER` | FTP 主機（如 `ftp.example.com`，不含協定前綴） |
| `FTP_USERNAME` | FTP 帳號 |
| `FTP_PASSWORD` | FTP 密碼 |
| `DEPLOY_PATH` | 上傳目錄（如 `/public_html/`，**結尾要有 `/`**） |

> staging 與 production 通常是同主機的不同目錄、或不同 FTP 帳號 — 所以 secrets 分開放在各自的 environment，不要放 repo 層級。

### 2. Repo 層級 Variables（`Settings` → `Secrets and variables` → `Actions` → `Variables`）

| Variable | 內容 |
|----------|------|
| `SITE_URL` | 正式網址（供 canonical / sitemap） |
| `FTP_PROTOCOL` | 選填，預設 `ftps`；老主機不支援 FTPS 時設 `ftp` |

### 3. 正式站人工核准（選用）

`production` environment → `Deployment protection rules` → 勾 `Required reviewers` 並指定人員。之後打 tag 觸發的正式站部署會停在待核准狀態，人工按下 Approve 才真的上傳。

---

## GitLab 設定

### 1. CI/CD Variables

repo → `Settings` → `CI/CD` → `Variables`，加入同樣 4 個 FTP 變數 + `SITE_URL`。

- staging / production 憑證不同時，同名變數各建一份，**Environment scope** 分別選 `staging` 與 `production`。
- 密碼類建議勾 `Masked`（log 中自動遮蔽）。

### 2. `Protected` 勾選注意（常見雷點）

變數勾了 `Protected` 就只會出現在 **protected branch / tag** 的 pipeline：

- `main` 通常預設 protected → staging 部署沒問題。
- 正式站由 tag `v*` 觸發 → 需到 `Settings` → `Repository` → `Protected tags` 把 `v*` 設為 protected，否則 pipeline 拿不到變數、部署被跳過。

### 3. 自簽憑證主機（選用）

老虛擬主機用自簽憑證導致 lftp 連線失敗時，設 `FTP_INSECURE=true` 關閉憑證驗證（預設開啟驗證，能不關就不關）。

---

## 驗證設定

1. **測試站**：push 一個 commit 到 `main` → 到 Actions / Pipelines 確認 `deploy-staging` 成功 → 打開測試站網址，並確認頁面原始碼含 `noindex`（staging build 的防爬是預期行為）。
2. **正式站**：依 release 流程先 `/bump-ver` 再打 tag（如 `v1.0.1`）並 push tag → 確認 `deploy-production` 成功（GitHub 有設 required reviewers 時需先核准）→ 打開正式站確認**沒有** `noindex`。

---

## 疑難排解

**deploy job 顯示警告後跳過**
四個 FTP 變數有缺。GitHub 檢查 environment 名稱是否剛好是 `staging` / `production`、secrets 是否放在 environment 層級；GitLab 檢查 environment scope 與 Protected 勾選（見上方雷點）。

**連線逾時 / TLS 握手失敗**
GitHub 設 repo variable `FTP_PROTOCOL=ftp`；GitLab 設 `FTP_INSECURE=true`。都無效時先用本機 FTP 客戶端確認主機、埠號與帳密可用。

**檔案傳到錯誤目錄**
檢查 `DEPLOY_PATH` 是否為 FTP 帳號視角的絕對路徑（常見為 `/public_html/` 或 `/htdocs/`），且結尾帶 `/`。

**正式站部署完全沒觸發**
tag 必須以 `v` 開頭（`v1.0.0`）；GitLab 另需確認 `v*` 為 protected tag（若變數勾了 Protected）。
