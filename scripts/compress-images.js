import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

// 設定：元画像フォルダと出力先フォルダ
const SRC_DIR = './dist/assets/images';
const DIST_DIR = './dist/assets/images-min';

// images-min/ を images/ に再帰的にマージ（上書きコピー）してから削除する
function mergeAndCleanup(srcDir, destDir) {
  for (const item of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, item.name);
    const destPath = path.join(destDir, item.name);
    if (item.isDirectory()) {
      fs.mkdirSync(destPath, { recursive: true });
      mergeAndCleanup(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
  fs.rmSync(srcDir, { recursive: true, force: true });
}

async function processImages(dir, tasks = []) {
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    const filePath = path.join(dir, item.name);

    if (item.isDirectory()) {
      await processImages(filePath, tasks);
      continue;
    }

    if (!/\.(jpg|jpeg|png|webp)$/i.test(item.name)) continue;

    const relativePath = path.relative(SRC_DIR, filePath);
    const destPath = path.join(DIST_DIR, relativePath);

    // 出力先のフォルダ構成を再現
    fs.mkdirSync(path.dirname(destPath), { recursive: true });

    // すでに出力ファイルが存在する場合はスキップ（差分のみ処理）
    if (fs.existsSync(destPath)) continue;

    // 圧縮処理（Promise を収集して後でまとめて待つ）
    let pipeline = sharp(filePath);

    if (/\.(jpg|jpeg)$/i.test(item.name)) {
      pipeline = pipeline.jpeg({ quality: 80, mozjpeg: true });
    } else if (/\.png$/i.test(item.name)) {
      pipeline = pipeline.png({ quality: 80, compressionLevel: 9 });
    }

    tasks.push(
      pipeline.toFile(destPath)
        .then(() => console.log(`圧縮成功: ${relativePath}`))
        .catch(err => console.error(`エラー (${item.name}):`, err))
    );
  }

  return tasks;
}

(async () => {
  if (!fs.existsSync(SRC_DIR)) {
    console.error(`元画像フォルダが見つかりません: ${SRC_DIR}`);
    process.exit(1);
  }

  fs.mkdirSync(DIST_DIR, { recursive: true });

  console.log('画像圧縮を開始します...');
  const tasks = await processImages(SRC_DIR);
  await Promise.all(tasks);

  console.log(`\n${tasks.length} 件の圧縮が完了しました。images/ にマージします...`);
  mergeAndCleanup(DIST_DIR, SRC_DIR);
  console.log('マージ完了。images-min/ を削除しました。');
})();
