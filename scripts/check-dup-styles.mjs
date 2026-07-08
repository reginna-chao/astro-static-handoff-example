/**
 * 樣式重用紀律門：掃描 src 的 .astro 原始碼，抓「跨檔一再重複的 utility 組合」。
 *
 * 立意（handoff 專案）：同一串 Tailwind utility 在多個檔案手抄多次，交接後後端
 * 每處都要各自維護，等於把設計決策散落各頁。這類重複應抽成 Astro 元件或
 * global.css 的 @layer components，讓「一個組合＝一個名字」。
 *
 * 檢查項目：
 *   1.（錯誤）跨檔重複的 utility 組合：同一組正規化 utility、token 數 ≥ minTokens、
 *      出現 ≥ minOccurrences 處、且橫跨至少 2 個檔案 → exit 1。
 *   2.（警告）<section> 缺語意掛鉤：section 只有 utility class、無 BEM 語意類名，
 *      後端切版難定位 → 僅警告，不影響 exit code。
 *
 * minTokens 門檻的理由：兩三個 utility 的小組合（如 `flex items-center gap-2`）是
 * Tailwind 慣用寫法，硬抽成元件反而過度工程；只有夠長的組合重複才值得抽象。
 * 同一檔案內的重複刻意豁免：那屬於元件自身的迭代問題（用迴圈/map 解決），
 * 本門檻鎖定的是「跨檔手抄」這種真正會擴散維護成本的重複。
 *
 * 限制：含模板插值的 class（`class={...}` 或值內含 `${` / `{`）無法靜態正規化，
 * 一律跳過不比對；utility/semantic 分類為啟發式（見 classifyToken），允許不完美。
 *
 * 純 Node 實作、無外部相依。無副作用（唯讀掃描），以 exit code 表達結果。
 * 核心偵測邏輯為 exported 純函式，供 tests/unit 直接測。
 */
import { readdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const SRC = 'src';

// Tailwind v4 常見 utility 字根（以 `-` 或字尾為邊界比對，涵蓋 `flex` 與 `flex-col`）。
// 啟發式清單，允許不完美；漏判只是少報一組重複，不會誤擋語意類名。
const UTILITY_ROOTS = [
  // layout / display
  'flex', 'grid', 'block', 'inline', 'hidden', 'contents', 'container', 'table', 'flow-root',
  'relative', 'absolute', 'fixed', 'sticky', 'static', 'float', 'clear', 'isolate', 'box',
  'visible', 'invisible', 'collapse',
  // spacing
  'p', 'px', 'py', 'pt', 'pr', 'pb', 'pl', 'ps', 'pe',
  'm', 'mx', 'my', 'mt', 'mr', 'mb', 'ml', 'ms', 'me',
  'gap', 'space',
  // sizing
  'w', 'h', 'min-w', 'min-h', 'max-w', 'max-h', 'size', 'aspect',
  // typography
  'text', 'font', 'leading', 'tracking', 'indent', 'align', 'list', 'whitespace', 'break',
  'truncate', 'underline', 'overline', 'no-underline', 'line-through', 'decoration',
  'uppercase', 'lowercase', 'capitalize', 'italic', 'not-italic', 'antialiased',
  // backgrounds / borders / effects
  'bg', 'from', 'via', 'to', 'fill', 'stroke',
  'border', 'rounded', 'divide', 'ring', 'outline', 'shadow', 'opacity',
  'blur', 'backdrop', 'brightness', 'contrast', 'grayscale', 'invert', 'saturate', 'sepia',
  // flexbox / grid alignment
  'items', 'justify', 'content', 'self', 'place', 'grow', 'shrink', 'basis', 'order',
  'col', 'row', 'grid-cols', 'grid-rows', 'grid-flow', 'auto-cols', 'auto-rows',
  // positioning
  'inset', 'top', 'right', 'bottom', 'left', 'start', 'end', 'z',
  // overflow / object
  'overflow', 'overscroll', 'object', 'scroll', 'snap', 'touch',
  // transitions / transforms / animation
  'transition', 'duration', 'delay', 'ease', 'animate', 'will-change',
  'scale', 'rotate', 'translate', 'skew', 'origin', 'transform',
  // interactivity
  'cursor', 'select', 'pointer-events', 'resize', 'appearance', 'accent', 'caret',
  // accessibility
  'sr-only', 'not-sr-only',
  // misc grouping variants
  'group', 'peer', 'columns',
];

const UTILITY_ROOT_RE = new RegExp(`^-?(?:${UTILITY_ROOTS.join('|')})(?:-|$)`);

/** 判定單一 class token 是 Tailwind utility 還是語意類名（純函式，啟發式） */
export function classifyToken(token) {
  if (!token) return 'semantic';
  if (token.includes(':')) return 'utility'; // variant 前綴：hover: / lg: / max-lg:
  if (token.includes('[')) return 'utility'; // arbitrary value：top-[3px]
  if (token.includes('/')) return 'utility'; // 分數/透明度：w-1/2、bg-black/50
  if (UTILITY_ROOT_RE.test(token)) return 'utility'; // 含負值前綴的字根比對
  return 'semantic';
}

/** 正規化 class 值：僅取 utility token → 排序 → 去重 → join 成比對 key（純函式） */
export function normalizeClassValue(value) {
  const utilities = value
    .split(/\s+/)
    .filter(Boolean)
    .filter((token) => classifyToken(token) === 'utility');
  return [...new Set(utilities)].sort().join(' ');
}

/** 由字元 index 反查行號（1-based，純函式） */
function lineOf(source, index) {
  let line = 1;
  for (let i = 0; i < index && i < source.length; i++) {
    if (source[i] === '\n') line += 1;
  }
  return line;
}

/**
 * 抽出檔中所有靜態 class 屬性值 → 正規化 entry（純函式）。
 * 含模板插值（`class={...}` 或值內含 `${` / `{`）者跳過不比對。
 */
export function extractClassEntries(source, file) {
  const entries = [];
  const re = /class\s*=\s*("([^"]*)"|'([^']*)')/g;
  let match;
  while ((match = re.exec(source)) !== null) {
    const value = match[2] !== undefined ? match[2] : match[3];
    if (value.includes('${') || value.includes('{')) continue;
    const key = normalizeClassValue(value);
    const tokenCount = key ? key.split(' ').length : 0;
    entries.push({ file, line: lineOf(source, match.index), key, tokenCount });
  }
  return entries;
}

/**
 * 找出跨檔重複的 utility 組合（純函式）。
 * 條件：key 相同、tokenCount ≥ minTokens、出現 ≥ minOccurrences 處、橫跨 ≥ 2 檔。
 */
export function findDuplicateGroups(entries, { minTokens = 4, minOccurrences = 3 } = {}) {
  const byKey = new Map();
  for (const entry of entries) {
    if (!entry.key || entry.tokenCount < minTokens) continue;
    if (!byKey.has(entry.key)) byKey.set(entry.key, []);
    byKey.get(entry.key).push(entry);
  }

  const groups = [];
  for (const [key, occurrences] of byKey) {
    if (occurrences.length < minOccurrences) continue;
    const distinctFiles = new Set(occurrences.map((occ) => occ.file));
    if (distinctFiles.size < 2) continue; // 同檔內重複豁免（元件迭代自解）
    groups.push({ key, tokenCount: occurrences[0].tokenCount, occurrences });
  }
  return groups;
}

/**
 * <section> 語意掛鉤警告（純函式）。
 * section 開標籤只有 utility class（或無 class）→ 缺後端可定位的 BEM 語意類名。
 * 動態 class（`class={...}` 或 `class:list={...}`）視為動態、無法靜態判定語意，一併跳過。
 */
export function findMissingSectionHooks(source, file) {
  const warnings = [];
  const re = /<section\b[^>]*>/gi;
  let match;
  while ((match = re.exec(source)) !== null) {
    const tag = match[0];
    const line = lineOf(source, match.index);
    if (/class(?::list)?\s*=\s*\{/.test(tag)) continue;

    const classMatch = tag.match(/class\s*=\s*"([^"]*)"/) ?? tag.match(/class\s*=\s*'([^']*)'/);
    if (!classMatch) {
      warnings.push(`${file}:${line} <section> 無 class 屬性（缺語意掛鉤，後端切版難定位）`);
      continue;
    }

    const value = classMatch[1];
    if (value.includes('${') || value.includes('{')) continue;
    const hasSemantic = value
      .split(/\s+/)
      .filter(Boolean)
      .some((token) => classifyToken(token) === 'semantic');
    if (!hasSemantic) {
      warnings.push(`${file}:${line} <section> 僅有 utility class、無語意掛鉤（建議加 BEM 類名供後端定位）`);
    }
  }
  return warnings;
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
  if (!existsSync(SRC)) {
    console.error(`[check-dup-styles] 找不到 ${SRC}/。`);
    return 1;
  }

  const astroFiles = (await walk(SRC)).filter((f) => f.endsWith('.astro'));
  const allEntries = [];
  const warnings = [];

  for (const file of astroFiles) {
    const source = await readFile(file, 'utf8');
    const rel = file.split(path.sep).join('/'); // 統一分隔符（Windows 反斜線 → /）
    allEntries.push(...extractClassEntries(source, rel));
    warnings.push(...findMissingSectionHooks(source, rel));
  }

  const groups = findDuplicateGroups(allEntries);

  for (const warning of warnings) console.warn(`⚠ ${warning}`);

  if (groups.length > 0) {
    for (const group of groups) {
      console.error(`✗ 重複 utility 組合（${group.tokenCount} tokens、${group.occurrences.length} 處）：`);
      console.error(`    ${group.key}`);
      for (const occ of group.occurrences) console.error(`      - ${occ.file}:${occ.line}`);
    }
    console.error(
      `\n[check-dup-styles] 失敗：${groups.length} 組跨檔重複的 utility 組合（≥3 處），請抽成 Astro 元件或 @layer components。`,
    );
    return 1;
  }

  console.log(
    `[check-dup-styles] 通過：掃描 ${astroFiles.length} 個 .astro 檔，無跨檔 ≥3 處的重複 utility 組合（警告 ${warnings.length} 項）。`,
  );
  return 0;
}

// CLI entry（被測試 import 時不執行）
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exit(await main());
}
