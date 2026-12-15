# Proposal

## Why

`article-list` のシナリオは URL の例が `?source=zenn`（小文字）だが、フィルターボタンが URL に書くのは `?source=ZENN` で、`dashboard-filter` の spec と E2E も大文字を前提にしている。spec どうしの食い違いを解消する（#14）。

## What Changes

- `article-list` の「ソースフィルター適用」シナリオの URL 例を `?source=ZENN` にする。
- コードとテストは変更しない。

## Capabilities

### New Capabilities
<!-- なし -->

### Modified Capabilities
- `article-list`: ソースフィルターが URL に反映する値の表記を実装に合わせる。

## Impact

spec の文言のみ。範囲外: URL に小文字を手入力した場合の扱い（記事は絞り込まれるが、どのソースのボタンも選択状態にならない）。
