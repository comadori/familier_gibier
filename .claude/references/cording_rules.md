# Claude Code のコーディングルール

このプロジェクトのコード生成または修正時に、以下のコーディングルールを厳密に従う必要があります。本プロジェクトは伝統的なモノリシック型 Web フロントエンド（Vanilla JS/SCSS）であり、カスタマイズされた PRECSS ベースのデザインシステムを使用しています。

---

## 1. 技術スタック
- **HTML:** セマンティック HTML5（React/Next.js などのフロントエンドフレームワークは使用しません）。
- **CSS:** SCSS (Sass)。標準 CSS にコンパイルする必要があります。
- **JavaScript:** Vanilla JavaScript（ES6+）。
- **ライブラリ:** jQuery は特定プラグイン用途に限定して使用可能です。単純な DOM 操作には jQuery を使用しないでください。

---

## 2. ディレクトリ構造とアーキテクチャ
すべてのビルド用ソースファイルは `source/` ディレクトリ直下に配置する必要があります。

```text
project_root/
├── source/
│   ├── index.html          # メイン HTML テンプレート
│   ├── second.html         # サブページテンプレート
│   ├── common.js           # JavaScript 共通エントリースクリプト
│   ├── top.js              # トップページ用エントリースクリプト
│   ├── assets/
│   │   ├── icons/          # SVG UI アイコン（例：arrowR.svg, close.svg）
│   │   └── images/         # コンテンツ画像
│   ├── public/             # dist/ に直接コピーされる静的アセット
│   └── scss/               # PRECSS 構造化 SCSS ファイル
│       ├── base/           # _reset.scss, _base.scss, _variables.scss
│       ├── layout/         # _common.scss, _container.scss, _index.scss
│       ├── components/     # UI コンポーネントファイル（例：_editor.scss）
│       ├── utilities/      # ユーティリティクラス（_space.scss, _text.scss, _display.scss）
│       ├── mixins/         # ミキシン定義（_mediaquery.scss, _mixin.scss）
│       ├── vendors/        # サードパーティスタイル
│       ├── print.scss      # 印刷用スタイル
│       └── style.scss      # SCSS エントリーポイント（全 scss ファイルをインポート）
├── .claude/
│   └── references/
│       └── cording_rules.md    # このルールファイル
└── vite.config.js          # Vite 設定
```

## 3. CSS/SCSS アーキテクチャ（PRECSS ベース）
CSS 設計（クラス命名プレフィックス、命名規則・省略ルール、Modifier の記述ルールなど）は [css_design_system.md](./css_design_system.md) に従ってください。このセクションでは SCSS 実装に関するルールのみを定義します。

### 3.1 SCSS ネスティング & ファイル作成ルール（厳密）
- デザインから新しい UI コンポーネントを追加する場合、`source/scss/components/` 配下に新しいパーシャルファイルを作成し（例：`_card.scss`）、**`source/scss/style.scss` 内にインポートされることを確認してください**。
- **必須ネスティングスタイル:** SCSS ネスティングと親セレクタアンパサンド（`&`）を厳密に使用して、プレフィックス、ブロック、エレメントを接続する必要があります。基本クラス名を別の行で繰り返してはいけません。

#### 【ネスティングコードサンプル】
SCSS の構造関係は以下の形式で記述する必要があります：
```scss
// 良い例
.bl_card {
  display: block;
  
  &_title {
    margin-top: map-get($margin, 'thin');
    @include fontsize('h3'); /* 正解：フォントミキシンを活用 */
  }
  
  &_text {
    @include fontsize('paragraph'); /* 正解：フォントミキシンを活用 */
  }
  
  // Modifier はダブルアンダースコアで接続（HTML ではベースクラスと併記）
  &__horizontal {
    display: flex;
    
    .bl_card_title {
      margin-top: 0;
    }
  }
}

// 悪い例（書かないでください）
.bl_card {
  display: block;
}
.bl_card_title {
  font-size: 1.5rem; /* ハードコードされており、ネストされていない - 禁止 */
}
```

### 3.2 フォントサイズマッピング & 置換ルール（厳密）
デザインデータから生のピクセル/rem 値を `font-size` プロパティに直接ハードコードしてはいけません。事前定義された SCSS マップに対応させる必要があります。

#### 3.2.1 Figma 変数の取得とフォントサイズ再計算
Figma のデザイン変数（フォント・カラー・セクション幅）は `get-variables`（`/get-variables`）、clamp の再計算は `recalc-fontsize`（`/recalc-fontsize`）で行います。両方を含む一連の流れは `figma-to-code`（`/figma-to-code`）で行います。

- スキルファイル：`.claude/skills/get-variables/SKILL.md`、`.claude/skills/recalc-fontsize/SKILL.md`、`.claude/skills/figma-to-code/SKILL.md`
- 置換出力の対象ファイル：`source/scss/mixins/_fonts.scss`
- 情報源：Figma の `fontSize` 変数。PC は `$fontsize`（clamp）、SP は `$fontsize_sp`（px のまま）
- 画面幅：最大 1280px、最小 900px（固定）
- 最小サイズ：PC の値の 80%（PC の値が 100%）
- Rem ベース：`1rem = 16px`
- 中間式形式：`a rem + b vw`

#### 【事前定義フォントサイズマップ】
⚠️ **重要:** このマップはプロジェクトごとに異なる可能性があります。コンポーネントを実装する際は、まず `source/scss/mixins/_fonts.scss` の実際のマップを確認してから進めてください。

現在のプロジェクトのマップ例（`source/scss/mixins/_fonts.scss`）：
```scss
$fontsize: (
  'h1': clamp(1.8rem, -0.9rem + 3.6vw, 2.25rem), // 36px (Min: 28.8px)
  'h2': clamp(1.5rem, -0.75rem + 3vw, 1.875rem), // 30px (Min: 24px)
  'h3': clamp(1.3rem, -0.65rem + 2.6vw, 1.625rem), // 26px (Min: 20.8px)
  'h4': clamp(1.2rem, -0.6rem + 2.4vw, 1.5rem), // 24px (Min: 19.2px)
  'h5': clamp(1.1rem, -0.55rem + 2.2vw, 1.375rem), // 22px (Min: 17.6px)
  'h6': clamp(1rem, -0.5rem + 2vw, 1.25rem), // 20px (Min: 16px)
  'large': clamp(0.9rem, -0.45rem + 1.8vw, 1.125rem), // 18px (Min: 14.4px)
  'paragraph': clamp(0.8rem, -0.4rem + 1.6vw, 1rem), // 16px (Min: 12.8px)
  'small': clamp(0.7rem, -0.35rem + 1.4vw, 0.875rem), // 14px (Min: 11.2px)
  'x_small': clamp(0.6rem, -0.3rem + 1.2vw, 0.75rem) // 12px (Min: 9.6px)
);

$fontsize_sp: (
  'h1': 30px,
  'h2': 26px,
  'h3': 24px,
  'h4': 22px,
  'h5': 20px,
  'h6': 18px,
  'large': 16px,
  'paragraph': 14px,
  'small': 12px,
  'x_small': 10px,
);
```

**【適用ロジック】**
デザインのデスクトップとモバイルビューの両方からフォントサイズを分析します。上記のマップから最も近いキー（例：'paragraph', 'h3'）にマッチさせます。
 - デスクトップスタイル：$fontsize マップから値を抽出（clamp 関数を活用）。
 - モバイルスタイル（メディアクエリ内）：$fontsize_sp マップから値を抽出（px 値を活用）。

⚠️ 重要な制約：新しいサイズの Mention ルール
テキスト要素のフォントサイズが上記のキー（h1 から x_small）のいずれにも対応していない場合、自動的にコードを生成しないでください。実行を一時停止し、ユーザーに明示的に尋ねてください：「[要素]のフォントサイズが既存キーと一致しません。新しいサイズを定義するか、既存のものを使用すべきですか？」

### 3.3 テキストユーティリティクラス適用ルール（厳密）
本プロジェクトには、`source/scss/utilities/_text.scss` にテキストスタイル専用のユーティリティファイルがあります。デザインデータに基づいてテキスト要素のスタイリングを行う場合、コンポーネントファイル内で重複するスタイルルールを記述するのではなく、これらの事前定義されたユーティリティクラス（`.ut_`）を優先して適用する必要があります。

#### 【`_text.scss` に期待されるユーティリティクラス】
以下のネーミング規則に従う一般的なテキストプロパティのクラスを探して適用してください：
- **テキストアライメント:** `.ut_tal`（左）、`.ut_tac`（中央）、`.ut_tar`（右）
- **フォントウェイト:** 定義されている場合はウェイトユーティリティを探します（例：`.ut_fw_bold`, `.ut_fw_normal`）
- **その他のテキストスタイル:** デザインデータで見つかったプロパティに対応する標準的な植字ユーティリティ。

#### 【適用ロジック】
1. コンポーネント SCSS ファイル内で `text-align`、`font-weight`、カスタムテキストカラーなどのプロパティを記述する前に、対応するユーティリティクラスが存在するか確認します。
2. テキスト修正が汎用またはセカンダリの場合（例：特定のブロック上で中央寄せが必要な特定段落）、HTML 要素に `.ut_` クラスを直接適用します。
3. これらのユーティリティクラスに基本的なテキストアライメントと標準的なスペーシングをオフロードすることで、コンポーネント SCSS をクリーンに保ち、**「インラインスタイル禁止」**ポリシーに厳密に準拠します。

### 3.4 スペーシング（Margin & Padding）適用ルール（重要）
デザインデータから構造的なスペーシング（マージン/パディング）の生のピクセル（px）値をハードコードしてはいけません。事前定義された `$margin` マップまたは既存のユーティリティクラスを厳密に使用する必要があります。

#### 【事前定義スペーシングマップ（`_variables.scss` 内）】
```scss
// Spaces - vertical gap var
$margin: (
  fit: 0,
  thin: min(3vw, 2em),
  narrow: min(4vw, 3em),
  medium: min(6vw, 4em),
  wide: min(8vw, 6em),
  expand: min(12vw, 10em),
);
```
#### 【スペーシング制約 & ロジック】
1. 固定ピクセル（px）なし：コンポーネントのマージンやパディングに px を使用しないでください。スペーシングはレスポンシブで、em または vw を使用して調整する必要があります。（例外：アイコンまたは小さいテキストサイズの微調整は絶対必要な場合に限り px を使用できます）。
2. マップの再利用性：マップが $margin という名前であっても、margin と padding の両方のプロパティに対してこれらのマップキーを使用できます（例：margin-top: map-get($margin, 'medium'); または padding: map-get($margin, 'thin') 0;）。
3. トップダウンマージンルール：コンポーネント間またはエレメント間の垂直スペーシングは、デフォルトでは margin-top（上向き）で処理する必要があります。レイアウト一貫性が必須またはレイアウト構造的に必要な場合を除き、margin-bottom の使用を避けてください。
4. ユーティリティクラスを優先使用：本プロジェクトには事前定義されたスペーシングユーティリティ（例：scss/utilities/_space.scss 内）があります。一般的なレイアウトスペーシング用の `.ut_` ユーティリティクラスを HTML 要素に直接追加する優先度を高く、コンポーネント SCSS ファイルを最小限かつクリーンに保ちます。

### 3.5 メディアクエリブレークポイントルール
- 生のメディアクエリをハードコードしないでください（例：@media (max-width: 768px)）。
- `source/scss/mixins/_mediaquery.scss` 内に定義されているブレークポイントを読み、それに従う必要があります。すべてのレスポンシブトランジション用にプロジェクトの事前定義ミキシン（例：@include mq(...) または類似）を使用します。

### 3.6 Stylelint によるプロパティ順序チェック
本プロジェクトでは stylelint を導入しており、CSS プロパティの順序を `.stylelintrc.json` で定義されたルールに従って検出します。

**ワークフロー:**
1. SCSS コンポーネントをコーディングする際、自由な順序でプロパティを記述します
2. コーディング完了後、stylelint でプロパティ順序の違反をチェックします
3. 必要に応じて、手動でプロパティを `.stylelintrc.json` で定義された順序に並び替えます

**プロパティソート順序:**  
`.stylelintrc.json` の `order/properties-order` で定義されている順序に従います。現在の主要順序：
- `content`, `display`, `position`, `transform`
- `margin`, `padding`
- `width`, `height`
- `font`, `text`, `line-height`, `color`
- `border`, `background`, `opacity`
- その他のプロパティ

手動ソートにより、開発者がプロパティ配置の意図を保ちながら、最終的には全プロジェクト内で一貫したプロパティ配置が保証されます。

## 4. 厳密な制約 & 禁止事項（重要）
❌ インラインスタイルは厳密に禁止
 - HTML タグに style="..." 属性を挿入しないでください。
 - すべてのプレゼンテーション（マージン、パディング、色、レイアウト）は SCSS クラス経由でのみ処理する必要があります。
 - 軽微な調整（特定のマージンまたはテキストアライメントなど）が必要な場合、インラインスタイルの代わりに .ut_（ユーティリティ）クラスを使用します。
 - JavaScript によって処理される一時的な動的スタイルは、絶対的に回避不可能な場合（例：動的ツールチップの正確なピクセルポジショニング）を除き、element.style を直接変更するのではなく .is_ ステートクラスを活用します。

💡 出力トーン
 - インラインスタイルが悪い理由を説明しないでください。単に完全に避けてください。
