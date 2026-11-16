---
name: figma-to-code
description: "Figma フレームと HTML を figma.config.json で紐づけ（対話形式）、get-variables と recalc-fontsize で変数とフォントサイズをデザインに揃えるワークフロー。Use when: Figma のデザインをコード化し始める場合。"
argument-hint: "（任意）対象 HTML のパス。未指定なら対話で選ぶ"
user-invocable: true
---

# Figma デザイン → コード ワークフロー

1. `figma.config.json` を作成し、対象のフレームを取得する（対話形式）
2. `get-variables` で `base/_variables.scss` と GoogleFont を、`recalc-fontsize` で `mixins/_fonts.scss` を更新する

変数の取得・反映は各スキルの担当で、このスキルには手順を書かない。

Figma MCP の接続は [.mcp.json](/.mcp.json) で設定済み。ツールが使えない場合は `/mcp` で認証するようユーザーに依頼して待つ。

---

## ステップ1: `figma.config.json` を作成し、対象フレームを取得する

**URL やフレームを推測しない。必ずユーザーに尋ねる。**

### 1-1. 対象 HTML を決める

- 引数で HTML が指定されていればそれを使う。
- 無ければ `find source -name '*.html' -not -path '*/Templates/*'` で候補を出し、`AskUserQuestion` で選んでもらう。

### 1-2. 既存の設定を確認する

[figma.config.json](/figma.config.json) に対象 HTML の項目があれば、`AskUserQuestion` で「この設定を使う / URL を変更する」を尋ねる。「使う」ならステップ2へ。

### 1-3. フレーム URL を尋ねる

テキストで次の2つを尋ね、返答を待つ:

- **PC フレームの URL**（必須）
- **SP フレームの URL**（任意。無ければ「なし」と答えてもらう）

URL の取り方も添える: 「Figma でフレームを選択 → 右クリック →『選択範囲へのリンクをコピー』」。

URL から値を取り出す:

- `https://www.figma.com/design/<fileKey>/<ファイル名>?node-id=3-3` → `fileKey`、`nodeId: "3:3"`（`-` を `:` に変換）
- `/design/<fileKey>/branch/<branchKey>/...` の形式なら `branchKey` を `fileKey` に使う。
- `node-id` が無い URL はフレームが特定できないので、フレームを選択した状態のリンクを再度依頼する。

### 1-4. フレームを確認する

`get_metadata` を PC / SP の `nodeId` で呼び、ルート要素が `<frame>` であることと、その `name` を確認する。ユーザーに「PC: `PC`（1100px）、SP: `SP`（390px）で紐づけます」のように伝える。

SP が「なし」の場合は、`get_metadata`（`nodeId` 省略 → ページ id で再度呼ぶ）で PC フレームと同じ階層に `SP` という名前のフレームがあるか探す。見つかれば `AskUserQuestion` で使うか確認する。無ければ SP は未設定のまま進める。

### 1-5. 書き込む

`pages` 配列に追加（既存項目なら上書き）する:

```json
{
  "pages": [
    {
      "html": "source/index.html",
      "url": "https://www.figma.com/design/M4CTpTbRGkMgefvEJ2dxIc/StyleGuide?node-id=3-3&m=dev",
      "fileKey": "M4CTpTbRGkMgefvEJ2dxIc",
      "nodeId": {
        "pc": "3:3",
        "sp": "2:64"
      }
    }
  ]
}
```

`url` には PC フレームの URL を入れる。

---

## ステップ2: 変数とフォントサイズを反映する

ステップ1 の `figma.config.json` の URL（PC フレーム）を、次の2つのスキルに渡す。ロジックはここに書かず、各スキルの SKILL.md に従う。

### 2-1. 変数 → `base/_variables.scss` と HTML

[get-variables スキル](/.claude/skills/get-variables/SKILL.md) を実行する。`$maxWidth`・`$lang`・`$langEn`・カラー・GoogleFont 読み込みが更新される。

### 2-2. フォントサイズ → `mixins/_fonts.scss`

[recalc-fontsize スキル](/.claude/skills/recalc-fontsize/SKILL.md) を実行する。PC は clamp で再計算して `$fontsize` に、SP は px のまま `$fontsize_sp` に入れる（`minVW` / `maxVW` もスキルの固定値を使う）。

### 2-3. 確認

`npx sass --load-path=source/scss source/scss/style.scss > /dev/null` でコンパイルが通るか確認する。

---

## 完了報告

- 紐づけた HTML と PC / SP フレーム（名前と nodeId）
- `get-variables` と `recalc-fontsize` の完了報告（変更した変数、既存値のまま残したもの、GoogleFont の URL、反映したフォントサイズの表）
