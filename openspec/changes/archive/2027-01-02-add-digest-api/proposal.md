# Proposal

## Why

`/api/articles` は条件に合う記事を全件返すため、外部のダイジェスト生成が「前回の取得以降の未読を最大50件」のように必要な分だけ取得できない（issue #47）。

## What Changes

- `GET /api/articles` に `since`（この日時以降に最初に確認した記事）と `limit`（最大100件）を追加する。既存の `genre`・`source`・`status`・`kev` と組み合わせられる
- **BREAKING** `GET /api/articles` が返す項目を、`id`・`sourceType`・`title`・`url`・`publishedAt`・`tags`・`isRead`・`isFavorite` に絞る。説明文（`bodyText`）も返さなくなる
- 最終取得の日時と失敗したソースを返す `GET /api/status` を追加する

`sourceScore` は #46 で保存するようになってから追加する。

## Capabilities

### New Capabilities

- `digest-api`: 外部の読み手が、新しく集まった記事と取得の状態を読むための API

### Modified Capabilities

- `article-list`: `/api/articles` は説明文を含めて返す対象から外す

## Impact

- コード: `app/api/articles/route.ts`、`app/api/status/route.ts`（新規）、`lib/articles.ts`、`lib/scrape-status.ts` とテスト
- 画面: 影響なし。ページは DB を直接読み、`GET /api/articles` を呼ばない（リポジトリ内に利用箇所はない）
- 外部: `GET /api/articles` の他の項目を使う読み手がいれば、影響を受ける
- DB・依存・環境変数・費用: 変更なし
