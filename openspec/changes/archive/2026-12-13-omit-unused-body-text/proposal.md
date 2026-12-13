# Proposal

## Why

記事の全列をブラウザに渡しているため、画面に表示しない Qiita の本文全文も送られている（#16）。2026-12-13 の本番では `/api/articles` の約91%が本文だった。

## What Changes

- 記事を返すページと API は、説明文を表示するソース（GitHub Trending、CISA KEV）以外の `bodyText` を返さない。
- DB のデータ、埋め込み生成、画面の見た目は変えない。

## Capabilities

### New Capabilities
<!-- なし -->

### Modified Capabilities
- `article-list`: 表示しない本文をブラウザに送らない要件を追加する。

## Impact

`lib/articles.ts`、`app/page.tsx`、`app/api/articles/`。応答の `bodyText` は、対象外のソースでは `null` になる。範囲外: ページ分割。
