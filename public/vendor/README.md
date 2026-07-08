# vendor/ — 老框架/第三方直入檔案放置區

專案需要直接引入舊框架或第三方檔案（Bootstrap、Foundation、jQuery plugin 的 `.min.js`/`.css`…）時，放這裡。

## 這個目錄的特性

- **lint / typecheck / prettier 全部跳過**（`eslint.config.js`、`tsconfig.json`、`.prettierignore` 已設定）— 老程式碼不會噴警告、不會被重排版
- **原樣直出**：build 時原封不動複製到 `dist/vendor/`，路徑可預測，後端好引用
- **check-handoff 相容**：`.min.js` / `.min.css` 命名已豁免 hash 偵測

## 使用方式

檔案丟進來後，在需要的頁面或 `BaseLayout.astro` 直接寫傳統標籤：

```html
<link rel="stylesheet" href="/vendor/bootstrap.min.css" />
<script src="/vendor/bootstrap.bundle.min.js" is:inline></script>
```

（`is:inline` 告訴 Astro 不要打包這支 script，維持原樣輸出。）

## 提醒

- 優先用 `pnpm add` 安裝（`node_modules` 天然被所有工具忽略，且有版本管理）；直入檔案是「老專案相容」的後路
- `src/vendor/` 亦在忽略清單內（少數需要進打包流程的舊模組用），但交接案優先用 `public/vendor/`
- 本目錄的檔案**要進版控**（是交付產物的一部分）
