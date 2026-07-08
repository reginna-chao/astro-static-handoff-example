/**
 * 打包 dist/ 為 dist.zip 並 git commit（手動交付後端用）
 *
 * 用法（建議走 pnpm script，會先重 build 確保 zip 不是過期產物）：
 *   pnpm zip                      # build → dist.zip → git add + commit
 *   node scripts/zip-dist.mjs --no-commit     # 只壓縮，不 commit
 *   node scripts/zip-dist.mjs --no-structure  # zip 內不保留 dist/ 外層資料夾
 *
 * 副作用：覆寫 ./dist.zip；預設會執行 git add dist.zip + git commit。
 * 注意：CI 的 tag release 也會附 production build 的 zip；本腳本是給
 * 「手動交付 / 客戶要從 repo 拿檔」的路徑。
 */
import fs from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { pathToFileURL } from 'node:url';
// archiver v8 起改為 named export（class 形式）
import { ZipArchive } from 'archiver';

const execFileAsync = promisify(execFile);

const CONFIG = {
  zipPath: './dist.zip',
  distPath: './dist',
  /** true = zip 內保留 dist/ 外層資料夾；false = 直接是檔案內容 */
  keepFolderStructure: true,
  folderName: 'dist',
};

/** 壓縮 dist/ 為 dist.zip，回傳壓縮後 bytes */
export function zipDistFolder({ zipPath, distPath, keepFolderStructure, folderName } = CONFIG) {
  return new Promise((resolve, reject) => {
    if (!fs.existsSync(distPath)) {
      reject(new Error(`${distPath} 不存在，請先執行 pnpm build`));
      return;
    }

    if (fs.existsSync(zipPath)) {
      fs.unlinkSync(zipPath);
      console.log('[zip] 已刪除舊的 dist.zip');
    }

    const output = fs.createWriteStream(zipPath);
    const archive = new ZipArchive({ zlib: { level: 9 } });

    output.on('close', () => resolve(archive.pointer()));
    archive.on('error', reject);

    archive.pipe(output);
    // keepFolderStructure: dist.zip/dist/... ；否則 dist.zip/...
    archive.directory(distPath, keepFolderStructure ? folderName : false);
    archive.finalize();
  });
}

/** git add dist.zip + commit（無變更時安靜結束） */
export async function gitCommitZip(zipPath = CONFIG.zipPath) {
  await execFileAsync('git', ['add', zipPath]);
  console.log('[zip] git add dist.zip 完成');

  try {
    const { stdout } = await execFileAsync('git', ['commit', '-m', 'chore: update dist.zip']);
    console.log('[zip] git commit 完成');
    if (stdout) console.log(stdout.trim());
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes('nothing to commit')) {
      console.log('[zip] dist.zip 無變更，略過 commit');
    } else {
      throw error;
    }
  }
}

async function main() {
  const args = process.argv.slice(2);
  const noCommit = args.includes('--no-commit');
  const keepFolderStructure = !args.includes('--no-structure');

  const bytes = await zipDistFolder({ ...CONFIG, keepFolderStructure });
  console.log(`[zip] 壓縮完成：dist.zip（${(bytes / 1024).toFixed(1)} KB，${keepFolderStructure ? '含 dist/ 外層' : '純檔案內容'}）`);

  if (noCommit) {
    console.log('[zip] --no-commit：跳過 git 操作');
    return;
  }
  await gitCommitZip();
  console.log('[zip] 完成');
}

// CLI entry（被測試 import 時不執行）
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error('[zip] 失敗：', error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
