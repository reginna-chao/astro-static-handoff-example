import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import Breadcrumbs from '../../src/components/Breadcrumbs.astro';

async function renderBreadcrumbs(items: Array<{ title: string; href?: string }>) {
  const container = await AstroContainer.create();
  return container.renderToString(Breadcrumbs, { props: { items } });
}

describe('Breadcrumbs', () => {
  it('renders schema.org BreadcrumbList microdata with home first', async () => {
    const html = await renderBreadcrumbs([{ title: '最新消息', href: '/news.html' }, { title: '文章標題' }]);
    expect(html).toContain('itemtype="https://schema.org/BreadcrumbList"');
    expect(html).toContain('首頁');
    expect(html).toContain('content="1"'); // home position
    expect(html).toContain('content="3"'); // last item position
  });

  it('renders the last crumb as plain text with aria-current', async () => {
    const html = await renderBreadcrumbs([{ title: '目前頁面' }]);
    expect(html).toContain('aria-current="page"');
    expect(html).not.toContain('href="undefined"');
  });

  it('links intermediate crumbs', async () => {
    const html = await renderBreadcrumbs([{ title: '服務項目', href: '/services.html' }, { title: '內頁' }]);
    expect(html).toContain('href="/services.html"');
  });
});
