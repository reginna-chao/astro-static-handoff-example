import { describe, expect, it } from 'vitest';
import { findHtmlViolations, findHtmlWarnings, isHashedAssetName } from '../../scripts/check-handoff.mjs';

const CLEAN_HTML = `<!DOCTYPE html>
<html lang="zh-Hant-TW">
  <head><title>乾淨頁</title><link rel="stylesheet" href="/assets/css/BaseLayout.css"></head>
  <body><main><h1>內容</h1></main><script type="module" src="/assets/js/Header.js"></script></body>
</html>`;

describe('findHtmlViolations', () => {
  it('passes clean handoff HTML', () => {
    expect(findHtmlViolations(CLEAN_HTML, 'dist/index.html')).toEqual([]);
  });

  const cases: Array<[name: string, dirty: string, keyword: string]> = [
    ['scoped style hash attribute', '<div data-astro-cid-x3k2p9aq class="card">x</div>', 'data-astro-cid'],
    ['astro island element', '<astro-island uid="a1"><div>hydrated</div></astro-island>', 'astro-island'],
    [
      'view transitions marker',
      '<meta name="astro-view-transitions-enabled" content="true">',
      'View Transitions',
    ],
  ];

  it.each(cases)('detects %s', (_name, dirty, keyword) => {
    const violations = findHtmlViolations(CLEAN_HTML.replace('<h1>內容</h1>', dirty), 'dist/page.html');
    expect(violations).toHaveLength(1);
    expect(violations[0]).toContain('dist/page.html');
    expect(violations[0]).toContain(keyword);
  });

  it('reports each violation type independently', () => {
    const dirty = '<div data-astro-cid-abc123de></div><astro-island></astro-island>';
    expect(findHtmlViolations(dirty, 'p.html')).toHaveLength(2);
  });
});

describe('findHtmlWarnings', () => {
  it('warns on inline <style> outside noscript', () => {
    const html = '<head><style>.a{color:red}</style></head>';
    expect(findHtmlWarnings(html, 'p.html')).toHaveLength(1);
  });

  it('exempts <style> inside <noscript> (deliberate degradation)', () => {
    const html = '<noscript><style>.loader{display:none}</style></noscript>';
    expect(findHtmlWarnings(html, 'p.html')).toEqual([]);
  });

  it('still warns when a second style exists outside noscript', () => {
    const html = '<noscript><style>.a{}</style></noscript><style>.b{}</style>';
    expect(findHtmlWarnings(html, 'p.html')).toHaveLength(1);
  });
});

describe('isHashedAssetName', () => {
  const cases: Array<[basename: string, hashed: boolean]> = [
    ['index.CmQx3f9A.js', true],
    ['BaseLayout.kkGBFc4G.css', true],
    ['Header.js', false],
    ['BaseLayout.css', false],
    ['chunk-ScrollTrigger.js', false],
    ['jquery-3.7.1.min.js', false], // .min.* 豁免（第三方慣例命名）
  ];

  it.each(cases)('%s → hashed: %s', (basename, hashed) => {
    expect(isHashedAssetName(basename)).toBe(hashed);
  });
});
