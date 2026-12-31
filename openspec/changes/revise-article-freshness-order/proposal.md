# Proposal

## Why

GitHub Trending の記事は `publishedAt` が NULL で、一覧は公開日時の降順のため、NULL が先頭に並んで「一般」の上位を占める（2026-12-27 時点で上位39件がすべて GitHub）。記事を最後に確認した日時も記録していないので、Trending から外れたリポジトリが上位に残り続ける（issue #45）。

## What Changes

- 記事に、最初に確認した日時（`firstSeenAt`）と最後に確認した日時（`lastSeenAt`）を記録する。`lastSeenAt` は取得のたびに更新する
- 一覧の並び順を「公開日時。ない場合は最初に確認した日時」の降順にする。全ジャンルと `/api/articles` に適用する
- GitHub Trending は、直近の確認から3日より前にしか確認できていない記事を一覧に出さない。既読・お気に入りの記事は出し続ける。記事は削除しない
- 既存の記事の日時は、マイグレーションで `createdAt`・`updatedAt`・`publishedAt` から設定する

issue の例「`lastSeenAt` 降順を主キーにする」は採らない。公式ブログや CISA KEV のフィードは古い項目を毎回返すため、古い記事が毎日先頭に戻る（詳細は design.md）。

## Capabilities

### New Capabilities

なし。

### Modified Capabilities

- `article-list`: 一覧の並び順を変え、GitHub Trending の鮮度による絞り込みを追加する
- `article-fetch`: 取得のたびに確認日時を記録する

## Impact

- DB: `Article` に列を3つ追加（`firstSeenAt`、`lastSeenAt`、並び替え用の `sortAt`）。追加のみで、列の削除や記事の削除はない
- コード: `prisma/schema.prisma`、`lib/run-scrape.ts`、`lib/articles.ts`、`app/api/articles/route.ts` とそのテスト
- 運用: ビルドはマイグレーションを実行しないため、デプロイの前に本番 DB へ手動で適用する
- 依存・費用: 追加なし
