# Proposal

## Why

取得した約530件を一度に保存しており、1件でも失敗すると取得全体が失敗になり、取得の記録も残らない。また、一覧の並びに使う列にインデックスがなく、件数に比例して遅くなる（issue #49）。

## What Changes

- 記事の保存を20件ずつに分けて実行する
- 保存に失敗した記事があっても残りを保存し、失敗を取得の記録に残して画面に表示する。全件の保存に失敗したときだけ、全体を失敗にする
- `Article` に、一覧の並び順用と GitHub Trending の鮮度判定用の2つのインデックスを追加する

issue にある `isRead`・`isFavorite`・`publishedAt` のインデックスは追加しない（理由は design.md）。

## Capabilities

### New Capabilities

なし。

### Modified Capabilities

- `article-fetch`: 一部の記事の保存に失敗したときの扱いを追加する

## Impact

- コード: `lib/run-scrape.ts`、`prisma/schema.prisma` とテスト
- DB: インデックスを2つ追加する。データは変わらない。本番 DB に手動で適用する
- 画面・依存・環境変数・費用: 変更なし
- マージの順序: 取得の処理を変えるため、#48（#59）を本番の定期実行で確認した後にマージする
