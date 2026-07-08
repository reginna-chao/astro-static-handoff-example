import { describe, expect, it } from 'vitest';
import {
  classifyToken,
  normalizeClassValue,
  extractClassEntries,
  findDuplicateGroups,
  findMissingSectionHooks,
} from '../../scripts/check-dup-styles.mjs';

describe('classifyToken', () => {
  const cases: Array<[token: string, kind: 'utility' | 'semantic']> = [
    // utilities — common Tailwind roots
    ['flex', 'utility'],
    ['px-4', 'utility'],
    ['text-3xl', 'utility'],
    ['max-w-6xl', 'utility'],
    ['py-section', 'utility'], // "section" 只是 spacing scale 名，仍是 utility
    ['-mx-4', 'utility'], // 負值前綴
    // utilities — structural markers
    ['hover:flex', 'utility'], // variant 冒號
    ['max-lg:hidden', 'utility'],
    ['top-[3px]', 'utility'], // arbitrary value
    ['w-1/2', 'utility'], // 分數
    ['bg-black/50', 'utility'], // 透明度斜線
    // semantic — BEM / state / hook 類名
    ['hd', 'semantic'],
    ['main-menu__link', 'semantic'],
    ['js-ani', 'semantic'],
    ['is-visible', 'semantic'],
    ['u-nocopy', 'semantic'],
    ['', 'semantic'], // 空字串視為 semantic（不列入 utility key）
  ];

  it.each(cases)('classifies %s as %s', (token, kind) => {
    expect(classifyToken(token)).toBe(kind);
  });
});

describe('normalizeClassValue', () => {
  const cases: Array<[name: string, input: string, expected: string]> = [
    ['sorts utilities alphabetically', 'px-4 flex', 'flex px-4'],
    ['dedupes repeated utilities', 'flex flex px-4', 'flex px-4'],
    ['excludes semantic tokens', 'card flex px-4', 'flex px-4'],
    ['collapses irregular whitespace', '  flex   items-center  ', 'flex items-center'],
    ['returns empty string when only semantic tokens', 'hd js-ani u-nocopy', ''],
    ['returns empty string for empty input', '', ''],
    [
      'sorts a longer mixed combination',
      'text-3xl font-bold max-w-6xl mx-auto',
      'font-bold max-w-6xl mx-auto text-3xl',
    ],
  ];

  it.each(cases)('%s', (_name, input, expected) => {
    expect(normalizeClassValue(input)).toBe(expected);
  });
});

describe('extractClassEntries', () => {
  it('extracts a double-quoted class value', () => {
    const entries = extractClassEntries('<div class="px-4 flex">a</div>', 'a.astro');
    expect(entries).toEqual([{ file: 'a.astro', line: 1, key: 'flex px-4', tokenCount: 2 }]);
  });

  it('extracts a single-quoted class value', () => {
    const entries = extractClassEntries("<div class='px-4 flex'>a</div>", 'a.astro');
    expect(entries).toEqual([{ file: 'a.astro', line: 1, key: 'flex px-4', tokenCount: 2 }]);
  });

  it('excludes semantic tokens from the normalized key', () => {
    const entries = extractClassEntries('<div class="card flex px-4 py-2 gap-4">x</div>', 'a.astro');
    expect(entries).toEqual([
      { file: 'a.astro', line: 1, key: 'flex gap-4 px-4 py-2', tokenCount: 4 },
    ]);
  });

  it('yields an empty key when the value has only semantic tokens', () => {
    const entries = extractClassEntries('<div class="card hero">x</div>', 'a.astro');
    expect(entries).toEqual([{ file: 'a.astro', line: 1, key: '', tokenCount: 0 }]);
  });

  it('records 1-based line numbers for each match', () => {
    const src = ['<header>', '  <nav class="flex gap-4">', '  </nav>', '</header>'].join('\n');
    const entries = extractClassEntries(src, 'h.astro');
    expect(entries).toEqual([{ file: 'h.astro', line: 2, key: 'flex gap-4', tokenCount: 2 }]);
  });

  it('captures a class value spanning multiple lines', () => {
    const src = ['<div', '  class="flex', '  px-4"', '>'].join('\n');
    const entries = extractClassEntries(src, 'a.astro');
    // 行號取 `class` 起始處（第 2 行），值跨行仍正規化
    expect(entries).toEqual([{ file: 'a.astro', line: 2, key: 'flex px-4', tokenCount: 2 }]);
  });

  it('skips dynamic class expressions (class={...})', () => {
    expect(extractClassEntries('<div class={cls}>x</div>', 'a.astro')).toEqual([]);
  });

  it('skips static values containing template interpolation', () => {
    // ${...} 與裸 {...} 都無法靜態正規化 → 跳過
    const src = '<a class="flex ${state}"></a><b class="flex {open}"></b>';
    expect(extractClassEntries(src, 'a.astro')).toEqual([]);
  });

  it('collects multiple static entries with independent line numbers', () => {
    const src = ['<div class="flex gap-4">', '', '<span class="text-sm font-bold">'].join('\n');
    const entries = extractClassEntries(src, 'a.astro');
    expect(entries).toEqual([
      { file: 'a.astro', line: 1, key: 'flex gap-4', tokenCount: 2 },
      { file: 'a.astro', line: 3, key: 'font-bold text-sm', tokenCount: 2 },
    ]);
  });
});

describe('findDuplicateGroups', () => {
  const entry = (
    file: string,
    key: string,
    tokenCount: number = key.split(' ').length,
    line = 1,
  ) => ({ file, line, key, tokenCount });

  it('reports a combination repeated >=3 times across >=2 files', () => {
    const key = 'flex gap-4 px-4 py-2';
    const groups = findDuplicateGroups([
      entry('a.astro', key),
      entry('b.astro', key),
      entry('a.astro', key),
    ]);
    expect(groups).toHaveLength(1);
    expect(groups[0].key).toBe(key);
    expect(groups[0].tokenCount).toBe(4);
    expect(groups[0].occurrences).toHaveLength(3);
  });

  it('exempts repetition confined to a single file', () => {
    const key = 'flex gap-4 px-4 py-2';
    const groups = findDuplicateGroups([
      entry('a.astro', key),
      entry('a.astro', key),
      entry('a.astro', key),
    ]);
    expect(groups).toEqual([]);
  });

  it('ignores combinations below minTokens (default 4)', () => {
    const key = 'flex gap-4 px-4'; // 3 tokens
    const groups = findDuplicateGroups([
      entry('a.astro', key),
      entry('b.astro', key),
      entry('c.astro', key),
    ]);
    expect(groups).toEqual([]);
  });

  it('ignores combinations below minOccurrences (default 3)', () => {
    const key = 'flex gap-4 px-4 py-2';
    const groups = findDuplicateGroups([entry('a.astro', key), entry('b.astro', key)]);
    expect(groups).toEqual([]);
  });

  it('skips entries with an empty key', () => {
    const groups = findDuplicateGroups([
      entry('a.astro', '', 0),
      entry('b.astro', '', 0),
      entry('c.astro', '', 0),
    ]);
    expect(groups).toEqual([]);
  });

  it('honors overridden thresholds', () => {
    const key = 'flex px-4'; // 2 tokens
    const groups = findDuplicateGroups(
      [entry('a.astro', key), entry('b.astro', key)],
      { minTokens: 2, minOccurrences: 2 },
    );
    expect(groups).toHaveLength(1);
    expect(groups[0].key).toBe(key);
  });
});

describe('findMissingSectionHooks', () => {
  it('warns on a <section> with no class attribute', () => {
    const warnings = findMissingSectionHooks('<section>內容</section>', 'p.astro');
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('p.astro:1');
    expect(warnings[0]).toContain('無 class');
  });

  it('warns on a <section> carrying only utility classes', () => {
    const warnings = findMissingSectionHooks('<section class="flex px-4 py-section">x</section>', 'p.astro');
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('僅有 utility');
  });

  it('passes a <section> that includes a semantic hook class', () => {
    const warnings = findMissingSectionHooks('<section class="about flex px-4">x</section>', 'p.astro');
    expect(warnings).toEqual([]);
  });

  it('skips a <section> with a dynamic class expression', () => {
    const warnings = findMissingSectionHooks('<section class={cls}>x</section>', 'p.astro');
    expect(warnings).toEqual([]);
  });

  it('skips a <section> with a dynamic class:list expression', () => {
    const warnings = findMissingSectionHooks(
      "<section class:list={['foo', cond && 'bar']}>x</section>",
      'p.astro',
    );
    expect(warnings).toEqual([]);
  });

  it('does not report a class:list <section> as missing a class attribute', () => {
    const warnings = findMissingSectionHooks('<section class:list={base}>x</section>', 'p.astro');
    expect(warnings).toEqual([]);
  });

  it('reports each offending <section> with its own line number', () => {
    const src = [
      '<main>',
      '  <section>no class</section>',
      '  <section class="flex px-4">utility only</section>',
      '  <section class="about px-4">has hook</section>',
      '  <section class={dyn}>dynamic</section>',
      '</main>',
    ].join('\n');
    const warnings = findMissingSectionHooks(src, 'p.astro');
    expect(warnings).toHaveLength(2);
    expect(warnings[0]).toContain('p.astro:2');
    expect(warnings[0]).toContain('無 class');
    expect(warnings[1]).toContain('p.astro:3');
    expect(warnings[1]).toContain('僅有 utility');
  });
});
