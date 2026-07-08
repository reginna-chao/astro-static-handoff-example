/**
 * 交接乾淨度驗收：build 後掃描 dist/，違反不變量即以非零碼結束（CI 可失敗）。
 *
 * 檢查項目（handoff 模式）：
 *   1. HTML 內不得出現 data-astro-cid-*（scoped <style> 汙染）
 *   2. HTML 內不得出現 <astro-island>（client:* island runtime）
 *   3. HTML 內不得出現 View Transitions 啟用標記
 *   4. 資產檔名不得帶 hash（可預測命名）
 *   5. HTML 內不得出現 inline <style>（CSS 應為獨立檔案）→ 警告
 *
 * DEPLOY_MODE=direct 時整組跳過（該模式本來就允許 hash 與 VT）。
 * 核心偵測邏輯為 exported 純函式，tests/unit/check-handoff.test.ts 直接測。
 */
import { readdir, readFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const DIST = 'dist';

/** 掃描單頁 HTML，回傳違反不變量的錯誤訊息（純函式） */
export function findHtmlViolations(html, file) {
  const errors = [];

  if (/data-astro-cid-/.test(html)) {
    errors.push(`${file}: 發現 data-astro-cid-*（有元件使用了 scoped <style>，請改 Tailwind/全域 CSS）`);
  }
  if (/<astro-island/.test(html)) {
    errors.push(`${file}: 發現 <astro-island>（有元件使用了 client:* 指令，請改元件內 <script>）`);
  }
  if (/astro-view-transitions-enabled/.test(html)) {
    errors.push(`${file}: 發現 View Transitions 啟用標記（handoff 模式不得啟用 <ClientRouter />）`);
  }

  return errors;
}

/** 掃描單頁 HTML 的警告項；<noscript> 內的降級樣式屬刻意設計，排除之（純函式） */
export function findHtmlWarnings(html, file) {
  const warnings = [];

  const htmlWithoutNoscript = html.replace(/<noscript>[\s\S]*?<\/noscript>/gi, '');
  if (/<style[\s>]/.test(htmlWithoutNoscript)) {
    warnings.push(`${file}: 發現 inline <style>（確認是否刻意；CSS 應為獨立檔案交付）`);
  }

  return warnings;
}

/** 資產 hash 偵測：8 碼以上英數雜湊段（如 index.CmQx3f9A.js）；.min.* 豁免（純函式） */
export function isHashedAssetName(basename) {
  return /\.[A-Za-z0-9_-]{8,}\.(js|css)$/.test(basename) && !/\.min\.(js|css)$/.test(basename);
}

/** 讀取 .env（process.env 優先），供 DEPLOY_MODE 判斷 */
function readDeployMode() {
  if (process.env.DEPLOY_MODE) return process.env.DEPLOY_MODE;
  if (existsSync('.env')) {
    const match = readFileSync('.env', 'utf8').match(/^DEPLOY_MODE\s*=\s*(\S+)/m);
    if (match) return match[1];
  }
  return 'handoff';
}

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = await Promise.all(
    entries.map((entry) => {
      const full = path.join(dir, entry.name);
      return entry.isDirectory() ? walk(full) : [full];
    }),
  );
  return files.flat();
}

async function main() {
  const mode = readDeployMode();
  if (mode === 'direct') {
    console.log('[check-handoff] DEPLOY_MODE=direct，跳過交接乾淨度檢查。');
    return 0;
  }

  if (!existsSync(DIST)) {
    console.error(`[check-handoff] 找不到 ${DIST}/，請先執行 build。`);
    return 1;
  }

  const allFiles = await walk(DIST);
  const htmlFiles = allFiles.filter((f) => f.endsWith('.html'));
  const assetFiles = allFiles.filter((f) => /\.(js|css)$/.test(f));

  const errors = [];
  const warnings = [];

  for (const file of htmlFiles) {
    const html = await readFile(file, 'utf8');
    errors.push(...findHtmlViolations(html, file));
    warnings.push(...findHtmlWarnings(html, file));
  }

  for (const file of assetFiles) {
    if (isHashedAssetName(path.basename(file))) {
      errors.push(`${file}: 資產檔名疑似帶 hash（handoff 模式資產命名必須可預測）`);
    }
  }

  for (const warning of warnings) console.warn(`⚠ ${warning}`);
  for (const error of errors) console.error(`✗ ${error}`);

  if (errors.length > 0) {
    console.error(`\n[check-handoff] 失敗：${errors.length} 項違反交接乾淨度不變量。`);
    return 1;
  }

  console.log(
    `[check-handoff] 通過：${htmlFiles.length} 個 HTML、${assetFiles.length} 個資產檔皆符合交接乾淨度（警告 ${warnings.length} 項）。`,
  );
  return 0;
}

// CLI entry（被測試 import 時不執行）
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exit(await main());
}
