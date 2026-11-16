---
name: recalc-fontsize
description: "Figma の fontSize 変数から mixins/_fonts.scss の $fontsize（PC は clamp で再計算）と $fontsize_sp（SP は px のまま）を更新する。Use when: フォントサイズ見直し、clamp式再計算、_fonts.scss更新"
argument-hint: "（任意）Figma の URL。未指定なら figma.config.json から読む"
user-invocable: true
---

# フォントサイズ更新

Figma の `fontSize` 変数を取得し、[source/scss/mixins/_fonts.scss](/source/scss/mixins/_fonts.scss) の配列に入れる。他のスキルに依存せず単独で使える。**URL・値を推測しない。**

- **PC → `$fontsize`:** clamp で再計算する。
- **SP → `$fontsize_sp`:** Figma の値を px のまま入れる。

Figma MCP が使えない場合は `/mcp` で認証するようユーザーに依頼して待つ。ファイルを読む前に `create_session` を呼ぶ。

## 固定値

| 項目 | 値 |
| --- | --- |
| 最大画面幅 `maxVW` | 1280px |
| 最小画面幅 `minVW` | 900px |
| 最小フォントサイズ | PC の値の 80%（PC の値が 100%） |
| rem 基準 | `1rem = 16px` |

引数で指定されない限り、これらは毎回確認せずそのまま使う。

## 1. 取得する

- 引数の URL、無ければ [figma.config.json](/figma.config.json) の `pages` から `fileKey` と `nodeId.pc` / `nodeId.sp` を読む。複数あれば `AskUserQuestion` で選んでもらう。どちらも無ければ URL を尋ねる。`nodeId` は `3-3` → `3:3` と変換する。
- `get_variable_defs` を **PC / SP それぞれの nodeId で1回ずつ** 呼ぶ。SP が未設定なら PC のみ。
- 変数名 `fontSize/<接頭辞>_fsize_<キー>`（例: `fontSize/cm_fsize_h1`）の `<キー>` がマップのキー。`cm_` のような接頭辞は外す。`xsmall` は `x_small` に読み替える。
- `lineHeight/*` など `fontSize/` 以外の変数は扱わない。

## 2. PC を clamp で計算する

PC フレームの値を `maxPx` とする。

```
minPx  = maxPx * 0.8
minRem = minPx / 16
maxRem = maxPx / 16
b      = (maxPx - minPx) / (1280 - 900) * 100
aRem   = (minPx - (b / 100) * 900) / 16
clamp(minRem, aRem + bvw, maxRem)
```

- 小数は必要最小限（`b` と `aRem` は小数4桁程度）に丸める。`aRem` が負の値になるのは正常。
- 例: `45` → `clamp(2.25rem, 0.9178rem + 2.3684vw, 2.8125rem)`

## 3. `_fonts.scss` に反映する

- **`$fontsize`:** `'<キー>': clamp(...), // <maxPx>px (Min: <minPx>px)`。行末コメントはこの形式を保つ。
- **`$fontsize_sp`:** `'<キー>': <値>px,`。SP フレームが未設定なら変更しない。
- Figma に変数が無いキーは既存値のまま残す（キーを削除すると `@include fontsize(...)` の呼び出しが壊れる）。
- README コメントの `Maximum viewport width` / `Minimum viewport width` が 1280 / 900 になっているか確認し、違えば直す。
- 大小関係が不自然な値（例: `large` が `small` より小さい）は Figma の値のまま反映し、完了報告で指摘する。補正しない。
- 書き込み後に `npx sass --load-path=source/scss source/scss/style.scss > /dev/null` でコンパイルを確認する。

## 完了報告

次の表を出し、Figma に変数が無く既存値のままのキーも伝える。

| key | PC maxPx | minPx | clamp式 | SP px |
| --- | --- | --- | --- | --- |
