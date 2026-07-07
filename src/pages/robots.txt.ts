/**
 * robots.txt：環境變數驅動（取代舊流程「人工換 robots.txt / 上線前刪檔」）
 *
 * - PUBLIC_ENV=production：允許收錄 + 指向 sitemap
 * - 其他（測試站預設）：全面 Disallow，並與 BaseHead 的 noindex meta 呼應
 */
import type { APIRoute } from 'astro';
import { IS_PRODUCTION } from '../config/site';

export const GET: APIRoute = ({ site }) => {
  const body = IS_PRODUCTION
    ? `User-agent: *\nAllow: /\n\nSitemap: ${new URL('sitemap-index.xml', site)}\n`
    : `# 測試站：禁止搜尋引擎收錄（PUBLIC_ENV=production 時自動改為允許）\nUser-agent: *\nDisallow: /\n`;

  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
