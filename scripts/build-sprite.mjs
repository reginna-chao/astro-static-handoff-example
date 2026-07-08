/**
 * 將 src/icons/*.svg 合併為 public/sprite.svg（<symbol> + id="icon-檔名"）
 *
 * 頁面使用方式（或用 <Icon /> 元件）：
 *   <svg><use href="/sprite.svg#icon-email"></use></svg>
 *
 * 純 Node 實作、無外部相依。副作用：覆寫 public/sprite.svg。
 */
import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ICONS_DIR = 'src/icons';
const OUT_FILE = 'public/sprite.svg';

/** 取出單顆 SVG 的 viewBox、根節點呈現屬性與內容，轉為 <symbol> */
export function toSymbol(name, svgSource) {
  const openTag = svgSource.match(/<svg\b[^>]*>/i)?.[0] ?? '';
  const viewBoxMatch = openTag.match(/viewBox\s*=\s*"([^"]+)"/i);
  const viewBox = viewBoxMatch ? viewBoxMatch[1] : '0 0 24 24';

  // 根 <svg> 上的呈現屬性（fill/stroke 系列）必須搬到 <symbol> 上繼承下去：
  // 丟掉會讓 stroke 型 icon 失去線條（純線條圖形整顆消失、色塊被黑色填滿）
  const presentationAttrs = [...openTag.matchAll(/([a-zA-Z-]+)\s*=\s*"([^"]*)"/g)]
    .filter(([, key]) => !/^(xmlns(:[a-zA-Z]+)?|viewBox|width|height|id|class)$/i.test(key))
    .map(([, key, value]) => ` ${key}="${value}"`)
    .join('');

  const inner = svgSource
    .replace(/<\?xml[\s\S]*?\?>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<svg[^>]*>/i, '')
    .replace(/<\/svg>\s*$/i, '')
    .trim();

  return `  <symbol id="icon-${name}" viewBox="${viewBox}"${presentationAttrs}>\n    ${inner}\n  </symbol>`;
}

/** 組出完整 sprite 檔內容（純函式） */
export function buildSpriteContent(symbols) {
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" style="display:none">',
    ...symbols,
    '</svg>',
    '',
  ].join('\n');
}

async function build() {
  if (!existsSync(ICONS_DIR)) {
    console.warn(`[sprite] 找不到 ${ICONS_DIR}/，輸出空 sprite。`);
    await writeSprite([]);
    return;
  }

  const files = (await readdir(ICONS_DIR)).filter((f) => f.endsWith('.svg')).sort();
  const symbols = [];
  for (const file of files) {
    const name = path.basename(file, '.svg');
    const source = await readFile(path.join(ICONS_DIR, file), 'utf8');
    symbols.push(toSymbol(name, source));
  }

  await writeSprite(symbols);
  console.log(`[sprite] 已輸出 ${OUT_FILE}（${symbols.length} 個 icon）`);
}

async function writeSprite(symbols) {
  await mkdir(path.dirname(OUT_FILE), { recursive: true });
  await writeFile(OUT_FILE, buildSpriteContent(symbols), 'utf8');
}

// CLI entry（被測試 import 時不執行）
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await build();
}
