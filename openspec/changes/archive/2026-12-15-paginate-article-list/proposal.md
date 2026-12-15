# Proposal

## Why

記事一覧は、条件に合う記事を毎回すべて表示する。記事が増えるほどページが大きくなり、表示と操作が遅くなる（2026-12-15 時点の「一般」は約690件、圧縮前で約1.2MB）。

## What Changes

- 記事一覧を50件ずつ表示し、「前へ」「次へ」で移動できるようにする。現在のページと総件数も表示する。
- ページ番号は URL の `page` パラメータで管理する。
- ジャンル、ソース、状態、検索語を変えたら1ページ目に戻る。

## Capabilities

### New Capabilities
<!-- なし -->

### Modified Capabilities
- `article-list`: ページ分割の要件を追加する。

## Impact

- コード: `app/page.tsx`、`lib/articles.ts`、`app/_components/FilterBar.tsx`・`SearchBox.tsx`、ページ送りの部品を追加
- DB の変更、依存の追加、費用はいずれもなし。
- 範囲外: 古い記事の削除、「もっと見る」や無限スクロール、セマンティック検索の結果と `/api/articles` の分割。
