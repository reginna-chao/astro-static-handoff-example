import { describe, expect, it } from 'vitest';
import { toSymbol, buildSpriteContent } from '../../scripts/build-sprite.mjs';

const ICON_SVG = `<?xml version="1.0"?>
<!-- comment to strip -->
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor">
  <path d="M12 19V5" />
</svg>`;

describe('toSymbol', () => {
  it('extracts viewBox and inner content into a prefixed symbol', () => {
    const symbol = toSymbol('arrow-up', ICON_SVG);
    expect(symbol).toContain('id="icon-arrow-up"');
    expect(symbol).toContain('viewBox="0 0 24 24"');
    expect(symbol).toContain('<path d="M12 19V5" />');
  });

  it('strips xml declaration, comments, and the outer svg tag', () => {
    const symbol = toSymbol('x', ICON_SVG);
    expect(symbol).not.toContain('<?xml');
    expect(symbol).not.toContain('comment to strip');
    expect(symbol).not.toContain('<svg');
    expect(symbol).not.toContain('</svg>');
  });

  it('falls back to a default viewBox when missing', () => {
    const symbol = toSymbol('naked', '<svg><circle r="4" /></svg>');
    expect(symbol).toContain('viewBox="0 0 24 24"');
  });

  it('carries root presentation attributes onto the symbol (stroke icons stay visible)', () => {
    const stroked = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16" /></svg>`;
    const symbol = toSymbol('menu', stroked);
    expect(symbol).toContain('fill="none"');
    expect(symbol).toContain('stroke="currentColor"');
    expect(symbol).toContain('stroke-width="2"');
    expect(symbol).toContain('stroke-linecap="round"');
    // 非呈現屬性不得帶入
    expect(symbol).not.toContain('xmlns');
  });

  it('keeps fill="currentColor" for solid icons', () => {
    const solid = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M0 0h24v24H0z" /></svg>`;
    expect(toSymbol('solid', solid)).toContain('fill="currentColor"');
  });
});

describe('buildSpriteContent', () => {
  it('wraps symbols in a hidden svg root', () => {
    const sprite = buildSpriteContent([toSymbol('a', ICON_SVG)]);
    expect(sprite).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" aria-hidden="true"/);
    expect(sprite).toContain('id="icon-a"');
    expect(sprite.trimEnd()).toMatch(/<\/svg>$/);
  });

  it('produces a valid empty sprite for zero icons', () => {
    const sprite = buildSpriteContent([]);
    expect(sprite).toContain('<svg');
    expect(sprite).not.toContain('<symbol');
  });
});
