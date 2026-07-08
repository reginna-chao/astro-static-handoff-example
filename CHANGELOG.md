# Changelog

本專案的使用者可見變更紀錄。格式：`## vX.Y.Z（YYYY-MM-DD）`，由 `/bump-ver` 維護。

---

## v1.0.0（2026-07-08）

### 功能新增

- Astro 6 靜態官網 starter 初版：交接優先（check-handoff 驗證無框架雜訊、資產可預測命名、HTML 可讀）
- 環境變數驅動的測試站防爬（`PUBLIC_ENV` 控制 noindex + robots.txt）與 direct 模式 opt-in（`DEPLOY_MODE`）
- SEO 基礎建設：BaseHead（canonical/OG/Twitter）、JSON-LD（Organization + WebSite）、sitemap、麵包屑 microdata
- SVG sprite icon 流程與 GSAP 特效示範（pin／橫向捲動／SplitText，均按頁載入）
- Content Collections（services / works / news）與示範頁面
- Vitest 測試設施（check-handoff 偵測、sprite 解析、SEO 不變量元件斷言）
- Agent 編排（`.claude/`：/develop 單一入口 + coder/tester/reviewer/auditor/designer）
- CI/CD：GitHub Actions（check → ci-success → 測試站/正式站 FTP 部署 → Release）+ GitLab CI 對應
