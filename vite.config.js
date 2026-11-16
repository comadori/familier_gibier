import { defineConfig } from 'vite';
import fs from 'fs';
import { resolve } from 'path';
import purgeCss from 'vite-plugin-purgecss';

const sourceRoot = resolve(import.meta.dirname, 'source');

function collectHtmlEntries(dir, baseDir = dir, entries = {}) {
  const items = fs.readdirSync(dir, { withFileTypes: true });

  for (const item of items) {
    const fullPath = resolve(dir, item.name);

    if (item.isDirectory()) {
      collectHtmlEntries(fullPath, baseDir, entries);
      continue;
    }

    if (!item.name.endsWith('.html')) {
      continue;
    }

    const relPath = fullPath
      .replace(`${baseDir}/`, '')
      .replace(/\\/g, '/');

    const key = relPath
      .replace(/\.html$/, '')
      .replace(/\//g, '__');

    entries[key] = fullPath;
  }

  return entries;
}

export default defineConfig({
  root: 'source', // ルートディレクトリ
  base: './',
  css: {
    preprocessorOptions: {
      scss: {},
    },
  },
  build: {
    outDir: '../dist', // プロジェクトルート直下にdistフォルダを出力
    emptyOutDir: true,
    assetsInlineLimit: 0,
    rollupOptions: {
      input: collectHtmlEntries(sourceRoot),
      output: {
        assetFileNames: (assetInfo) => {
          const name = assetInfo.name ?? '';
          if (/\.(png|jpe?g|gif|svg|webp|avif)$/.test(name)) {
            // originalFileNames から assets/images/ 以下のパスを復元してディレクトリ構造を保持する
            const original = (assetInfo.originalFileNames ?? [])[0] ?? '';
            const m = original.replace(/\\/g, '/').match(/(assets\/images\/.+)/);
            if (m) return m[1];
            return 'assets/images/[name][extname]';
          }
          if (name.endsWith('.css')) {
            return 'assets/css/[name][extname]';
          }
          return 'assets/[name][extname]';
        },
      },
    },
  },
  plugins: [
    purgeCss({
      // ライブラリのJSで読み込まれるクラスをスキャン対象に追加
      content: [
        './source/**/*.html',
        './source/**/*.js',
        // './node_modules/glightbox/dist/js/glightbox.js',
        // './node_modules/swiper/swiper-bundle.mjs',
      ],
      safelist: {
        standard: [/where/], // reset の :where() 系ルールが PurgeCSS に未使用扱いされ消えるのを防ぐ
        // deep: [/^swiper/, /^g/], // 念のため残す（動的生成クラスの保険）
      },
    }),
  ],
});
