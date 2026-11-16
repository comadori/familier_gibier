# MarkUp Base
Pure Starter Template Folder.
Node version @24.22.1

## Table of Contents
- [プロジェクトフォルダ構成](#プロジェクトフォルダ構成)
- [SCSS ファイル構成](#scss-ファイル構成)
- [開発前のToDo](#開発前のtodo)
- [開発手順](#開発手順)

## プロジェクトフォルダ構成
```javascript
pure_starter/
├── package.json
├── README.md
├── scripts/
│   ├── build.js              // ビルド後処理（ラッパーJSの集約・画像の同期コピー）
│   ├── strip-dreamweaver.js  // DWTのコメントタグを削除するscript（build.jsから実行）
│   └── compress-images.js    // 画像を圧縮するscript
├── source/
│   ├── index.html
│   ├── common.js             // 全ページ共通のエントリースクリプト（個別で必要であれば追加できる）
│   ├── Templates/            // Dreamweaverテンプレート（.dwt）
│   ├── assets/
│   ├── public/
│   └── scss/
└── vite.config.js
```

## SCSS ファイル構成
```javascript
source/scss
├── base
│   ├── _base.scss
│   ├── _reset.scss
│   └── _variables.scss
├── components
│   └── _editor.scss
├── layout
│   ├── _common.scss
│   ├── _container.scss
│   └── _index.scss
├── mixins
│   ├── _fonts.scss
│   ├── _index.scss
│   ├── _mediaquery.scss
│   └── _mixin.scss
├── utilities
│   ├── _animation.scss
│   ├── _display.scss
│   ├── _index.scss
│   ├── _space.scss
│   └── _text.scss
├── vendors　               // 外部読み込みJS用のスタイルがあれば格納する
├── print.scss
└── style.scss
```

## 開発前のToDo
### 1. safelistへの追加
PurgeCSSでJS依存のCSSが消えるため、`vite.config.js`のpurgeCssにJSプラグインを追記すること。
```javascript
    purgeCss({
      // ライブラリのJSで読み込まれるクラスをスキャン対象に追加
      content: [
        './source/**/*.html',
        './source/**/*.js',
        './node_modules/glightbox/dist/js/glightbox.js',
        './node_modules/swiper/swiper-bundle.mjs',
      ],
      safelist: {
        deep: [/^swiper/, /^g/], // 念のため残す（動的生成クラスの保険）
      },
    }),
```
### 2. その他注意点
 - **スタイルの読み込みについて**  
   CSSはHTMLの`<link>`ではなく、エントリースクリプトの`import`で読み込む（例：`common.js`が`scss/style.scss`、`top.js`が`scss/seasonal.scss`）。SCSSを追加・編集するときは、どのエントリースクリプトからimportされているか確認すること。
 - **画像は別コマンドで圧縮する**  
   ビルドが終わったら`npm run images`で`dist/assets/images-min`に圧縮画像が出力されて`images`に自動でマージされる。

## 開発手順
nodeのバージョンは[mise](https://mise.jdx.dev/)で管理している（`mise.toml`に記載）。

1. nodeをインストール（zshで実行）

```zsh
mise install
```
※miseを使わない場合は、`mise.toml`に記載のバージョンのnodeを別の方法でインストールする。

2. 依存パッケージをインストール（zshで実行）

```zsh
npm install
```

3. 開発サーバー起動

```zsh
npm run dev
```

4. SCSSのチェック（stylelint）

```zsh
npm run lint:scss
```
※プロパティの記述順などを自動修正する場合は`npm run lint:scss:fix`

5. ビルド

```zsh
npm run build
```
※ビルドの最後に、`dist`に出力されたJSの一覧がターミナルに表示される。身に覚えのないJSが出力されていないか確認すること。
```
JS output:
  assets/common-xxxx.js (71.0 kB) ← index.html, company/about.html ほか5ページ
  assets/index-xxxx.js (76.6 kB) ← index.html
  assets/js/jquery-3.6.0.min.js (87.4 kB) [public] ← index.html ほか6ページ
```
 - `←`の右側は、そのJSを読み込んでいるHTML（他のJSから読み込まれている場合は`JS:`）。どこからも読み込まれていなければ「参照なし」と表示される。
 - `[public]`は`source/public`からそのままコピーされたJS。それ以外はViteが出力したJS。
 - ファイル名は、複数ページで共有されるJSなら元のファイル名（`common-xxxx.js`）、1ページだけで使うJSならそのHTMLのファイル名が付与される。

6. プレビュー

```zsh
npm run preview
```

7. ビルド（画像圧縮付き）

```zsh
npm run build && npm run images
```
※画像の圧縮処理が必要ない場合は`npm run build`のみでOK
