import { describe, expect, it } from 'vitest';
import { compact } from '../../src/lib/compact';

describe('compact', () => {
  it('drops empty strings, empty arrays, and undefined', () => {
    expect(
      compact({
        name: '公司名稱',
        legalName: '',
        sameAs: [],
        foundingDate: undefined,
      }),
    ).toEqual({ name: '公司名稱' });
  });

  it('keeps falsy-but-meaningful values (0, false, null 不在過濾清單)', () => {
    expect(compact({ count: 0, flag: false })).toEqual({ count: 0, flag: false });
  });

  it('keeps non-empty arrays and nested objects untouched', () => {
    const address = { '@type': 'PostalAddress', postalCode: '104' };
    expect(compact({ sameAs: ['https://example.org'], address })).toEqual({
      sameAs: ['https://example.org'],
      address,
    });
  });

  it('returns empty object for all-empty input', () => {
    expect(compact({ a: '', b: [], c: undefined })).toEqual({});
  });
});
