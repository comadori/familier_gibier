---
name: get-variables
description: "Figma のフレーム/セクションから variables を取得し、base/_variables.scss（$maxWidth・$lang・$langEn・カラー）と HTML の GoogleFont 読み込みを更新する。Use when: Figma の変数を取り込みたい、フォント・カラー・セクション幅をデザインに揃えたい"
argument-hint: "（任意）Figma の URL。未指定なら figma.config.json から読む"
user-invocable: true
---

# Figma variables 取得

Figma から変数を取得し、`source/scss/base/_variables.scss` などに反映する。**URL・値を推測しない。**

Figma MCP が使えない場合は `/mcp` で認証するようユーザーに依頼して待つ。ファイルを読む前に `create_session` を呼ぶ。

## 1. 対象を決める

- 引数に URL があれば `fileKey` / `nodeId`（`3-2` → `3:2`）を取り出す。`/branch/<branchKey>/` 形式なら `branchKey` を `fileKey` に使う。
- 無ければ [figma.config.json](/figma.config.json) の `pages` から読む。複数あれば `AskUserQuestion` で選んでもらう。
- どちらも無ければユーザーに URL を尋ねる。

## 2. 取得する

- `get_variable_defs` を `nodeId` で呼ぶ。指定がセクションやページでも動く。PC / SP のフレームが別々に分かれている場合は、それぞれのフレームで1回ずつ呼ぶ（フォントサイズはフレームごとに値が違う場合がある）。
- `get_metadata` で構造（`width`）を取得する。

変数名にはプロジェクト固有の接頭辞（例: `cm_`）が付くことがある。接頭辞を外してキーを判断する（`color/cm_baseColor` → `baseColor`、`fontFamily/cm_fontJP` → `fontJP`）。

## 3. `base/_variables.scss` に反映する

| 項目 | Figma の取得元 | 反映先 |
| --- | --- | --- |
| `$maxWidth` | `get_metadata` のコンテンツ幅 | `$maxWidth: <n>px;` |
| `$lang` | `fontFamily/*` のうち `JP` を含む変数、無ければ日本語フォントの `ffamily` | `$lang: '<フォント名>';` |
| `$langEn` | `fontFamily/*` のうち `En` を含む変数 | `$langEn: '<フォント名>';` |
| カラー | `color/<接頭辞>_<名前>`（接頭辞なしの `<接頭辞>_<名前>` も同様） | `$<名前>: #XXXXXX;` |

- **`$maxWidth`:** ルートの `PC` フレームの幅はビューポート幅なので除外する。その直下にあるコンテンツ用フレーム（例: `bl_editor`）の幅が最大のものを使う。決められなければユーザーに確認する。
- **`$lang` / `$langEn`:** 対応する変数が無い場合は既存値のまま残し、完了報告で伝える（別のフォントで埋めない）。
- **カラー:** 同名の変数があれば値を上書き（`gray` も含む）、無ければ追加する。`gray` で始まるものは `// Color Palette`、それ以外は `// Theme Color` のブロック末尾に置く。Figma に無い既存カラーは残す。16進は大文字、既存の揃え・表記を保つ。Figma のスペルはそのまま使う。
- 書き換え後は `npx sass --load-path=source/scss source/scss/style.scss > /dev/null` でコンパイルを確認する。

## 4. GoogleFont を HTML の `<head>` に入れる

対象 HTML（figma.config.json の `html`、無ければユーザーに確認）の `fonts.googleapis.com` の stylesheet link を、`$lang` / `$langEn`（と追加フォント）に合わせる。`preconnect` 2行はそのまま残す。

- 可変フォント版があるファミリは全範囲（Baloo 2 は `400..800`、Inter は `100..900`）。
- 可変版が無いファミリ（Zen Kaku Gothic New など）は、Figma のウェイト変数（`fweight` など）の値だけを個別指定する（`bold` → `700`。本文用に `400` も含める）。
- 静的ウェイトは昇順・セミコロン区切り、スペースは `+`、末尾は `&display=swap`。

```html
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Zen+Kaku+Gothic+New:wght@400;700&family=Baloo+2:wght@400..800&display=swap">
```

## フォントサイズについて

フォントサイズ（`fontSize/*`）は扱わない。clamp の再計算は [recalc-fontsize スキル](/.claude/skills/recalc-fontsize/SKILL.md) の担当。

## 完了報告

- 取得元のフレーム/セクション（名前と nodeId）
- `$maxWidth`・`$lang`・`$langEn`・カラーの変更点（Figma に無く既存値のまま残したものも）
- 更新後の GoogleFont URL
