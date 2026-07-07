// @ts-check
import { existsSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// 載入 .env（shell 環境變數優先於 .env 檔）
if (existsSync('.env')) {
  const shellEnv = { ...process.env };
  process.loadEnvFile('.env');
  Object.assign(process.env, shellEnv);
}

// 交付模式：handoff（預設，交後端切版）| direct（直接上線 opt-in，見 README）
const isDirect = process.env.DEPLOY_MODE === 'direct';

/**
 * 清理 Astro 內部模組名（如 index@_@astro、*_astro_type_script_index_0_lang），
 * 讓 handoff 模式的資產檔名可讀、可預測
 * @param {string} name
 */
function cleanChunkName(name) {
  return (
    name
      .replace(/\.astro_astro_type_script_index_\d+_lang/g, '')
      .replace(/_astro_type_script_index_\d+_lang/g, '')
      .replace(/@_@astro$/g, '')
      .replace(/@_@/g, '-')
      .replace(/[^a-zA-Z0-9-_.]/g, '-') || 'asset'
  );
}

/**
 * 【交接乾淨度】可預測資產命名（不做 hash）。
 * 用 outputOptions hook 收尾覆寫：Astro 對元件 <script> 的 client build
 * 會套自家 hash 命名、蓋過使用者的 rollupOptions.output，只能在此攔截。
 * @returns {import('vite').Plugin}
 */
function handoffAssetNamesPlugin() {
  return {
    name: 'handoff-clean-asset-names',
    apply: 'build',
    outputOptions(options) {
      // asset（CSS/圖片）兩個環境都會產出進 dist，一律清名
      options.assetFileNames = (asset) => {
        const raw = asset.names?.[0] ?? 'asset';
        const ext = raw.includes('.') ? (raw.split('.').pop() ?? 'bin') : 'bin';
        const base = cleanChunkName(raw.replace(/\.[^.]+$/, ''));
        return `assets/${ext}/${base}.${ext}`;
      };

      // entry/chunk 只處理瀏覽器端；server/prerender 端改名會讓 Astro 找不到 entry
      const environment = /** @type {{ environment?: { name?: string } }} */ (this).environment;
      if (environment?.name !== 'client') return;
      options.entryFileNames = (chunk) => `assets/js/${cleanChunkName(chunk.name)}.js`;
      options.chunkFileNames = (chunk) => `assets/js/chunk-${cleanChunkName(chunk.name)}.js`;
    },
  };
}

export default defineConfig({
  site: process.env.SITE_URL ?? 'https://example.com.tw',
  output: 'static',

  // 【交接乾淨度】輸出可讀 HTML，後端才好切版；direct 模式可自行改回 true
  compressHTML: false,

  // 【交接乾淨度】View Transitions 預設不啟用：
  // 不引入 <ClientRouter />（慣例約束，direct 模式才允許在 BaseLayout 開啟）
  integrations: [
    sitemap({
      // demo 頁為 noindex，不進 sitemap
      filter: (page) => !page.includes('/demo/'),
      // build.format: 'file' 實際檔案為 xxx.html，補上副檔名使 sitemap 與 canonical 一致
      serialize: (item) => {
        const url = new URL(item.url);
        if (url.pathname !== '/' && !url.pathname.endsWith('/') && !url.pathname.endsWith('.html')) {
          url.pathname += '.html';
          item.url = url.href;
        }
        return item;
      },
    }),
  ],

  build: {
    // 平面檔名輸出（about.astro -> /about.html），後端好對應
    format: 'file',
    // 【交接乾淨度】CSS 一律獨立檔案，不 inline 進 HTML
    inlineStylesheets: 'never',
    assets: 'assets',
  },

  vite: {
    // direct 模式：交還 Vite/Astro 預設 hash 命名（快取破壞）
    plugins: isDirect ? [tailwindcss()] : [tailwindcss(), handoffAssetNamesPlugin()],
    build: {
      // 【交接乾淨度】handoff 模式：script/小資產一律輸出獨立檔案（不 inline 進 HTML、不轉 base64）
      ...(isDirect ? {} : { assetsInlineLimit: 0 }),
    },
  },
});
