import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { afterEach, describe, expect, it, vi } from 'vitest';

/**
 * SEO 不變量的元件層斷言（.claude/rules/seo.md）：
 * noindex 由 PUBLIC_ENV 驅動；canonical 正規化；OG 完整。
 * PUBLIC_ENV 在 src/config/site.ts 模組載入時讀取 → 每個 case 用
 * resetModules + 動態 import 重新評估。
 */
async function renderBaseHead(env: string, props: Record<string, unknown> = {}) {
  vi.resetModules();
  vi.stubEnv('PUBLIC_ENV', env);
  const { default: BaseHead } = await import('../../src/components/BaseHead.astro');
  const container = await AstroContainer.create({
    astroConfig: { site: 'https://example.com.tw' },
  });
  return container.renderToString(BaseHead, {
    request: new Request('https://example.com.tw/index.html'),
    props,
  });
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('BaseHead', () => {
  it('outputs noindex meta on staging', async () => {
    const html = await renderBaseHead('staging');
    expect(html).toContain('name="robots"');
    expect(html).toContain('noindex');
  });

  it('omits noindex meta on production', async () => {
    const html = await renderBaseHead('production');
    expect(html).not.toContain('noindex');
  });

  it('keeps forced noindex on production when the page demands it', async () => {
    const html = await renderBaseHead('production', { noindex: true });
    expect(html).toContain('noindex');
  });

  it('normalizes index.html canonical back to /', async () => {
    const html = await renderBaseHead('production');
    expect(html).toContain('rel="canonical" href="https://example.com.tw/"');
  });

  it('renders title with site-name suffix and full OG set', async () => {
    const html = await renderBaseHead('production', { title: '關於我們', description: '頁面敘述測試' });
    expect(html).toContain('<title>關於我們 | 專案名稱</title>');
    expect(html).toContain('property="og:title"');
    expect(html).toContain('property="og:image"');
    expect(html).toContain('name="twitter:card"');
    expect(html).toContain('頁面敘述測試');
  });
});
