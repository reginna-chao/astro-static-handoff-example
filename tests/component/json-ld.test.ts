import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import JsonLd from '../../src/components/JsonLd.astro';

async function renderJsonLd() {
  const container = await AstroContainer.create({
    astroConfig: { site: 'https://example.com.tw' },
  });
  const html = await container.renderToString(JsonLd, {
    request: new Request('https://example.com.tw/'),
  });
  const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  if (!match) throw new Error('JSON-LD script tag not found');
  return JSON.parse(match[1]) as {
    '@context': string;
    '@graph': Array<Record<string, unknown>>;
  };
}

describe('JsonLd', () => {
  it('outputs Organization + WebSite in a @graph', async () => {
    const jsonLd = await renderJsonLd();
    expect(jsonLd['@context']).toBe('https://schema.org');
    const types = jsonLd['@graph'].map((node) => node['@type']);
    expect(types).toEqual(['Organization', 'WebSite']);
  });

  it('omits empty placeholder fields instead of emitting fake data', async () => {
    const jsonLd = await renderJsonLd();
    const [organization] = jsonLd['@graph'];
    // site.ts 佔位中 foundingDate/telephone/sameAs/address 為空 → 不得出現
    expect(organization).not.toHaveProperty('foundingDate');
    expect(organization).not.toHaveProperty('telephone');
    expect(organization).not.toHaveProperty('sameAs');
    expect(organization).not.toHaveProperty('address');
  });

  it('omits SearchAction when SITE.searchAction is off (default)', async () => {
    const jsonLd = await renderJsonLd();
    const website = jsonLd['@graph'][1];
    expect(website).not.toHaveProperty('potentialAction');
  });
});
