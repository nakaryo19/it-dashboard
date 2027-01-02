# digest-api Specification

## Purpose
アプリ内で有料の LLM を使わずに、外部のダイジェスト生成が新しい記事と取得の状態を必要な分だけ読めるようにする。

## Requirements

### Requirement: 指定した日時以降に集まった記事を取得できる
システムは `GET /api/articles` に `since` が指定されたとき、最初に確認した日時が `since` 以降の記事だけを返さなければならない（SHALL）。`since` はタイムゾーンつきの ISO 8601 の日時とする。既存の絞り込みと同時に使える。

#### Scenario: 前回の取得以降の未読
- **WHEN** `?genre=general&status=unread&since=2027-01-01T00:00:00Z` で取得する
- **THEN** 一般ジャンルの未読のうち、その日時以降に最初に確認した記事だけが返る

#### Scenario: 公開日が古い記事を新しく確認した
- **WHEN** 公開が1か月前で、最初の確認が `since` より後の記事がある
- **THEN** その記事も返る

#### Scenario: 日本時間での指定
- **WHEN** `since=2027-01-01T06:00:00+09:00` を、`+` を符号化して、または符号化せずに指定する
- **THEN** どちらも 2026-12-31T21:00:00Z 以降として扱われる

#### Scenario: 不正な日時
- **WHEN** `since` が日時として読めない、またはタイムゾーンがない
- **THEN** 400 とエラーの内容が返り、記事は返らない

### Requirement: 取得する件数を制限できる
システムは `GET /api/articles` に `limit` が指定されたとき、一覧と同じ並び順の先頭から `limit` 件までを返さなければならない（SHALL）。100 を超える指定は 100 件として扱う。指定がなければ件数を制限しない。

#### Scenario: 件数の指定
- **WHEN** 条件に合う記事が51件以上ある状態で `limit=50` を指定する
- **THEN** 並び順の先頭の50件が返る

#### Scenario: 上限を超える指定
- **WHEN** `limit=1000` を指定する
- **THEN** 最大100件が返る

#### Scenario: 不正な件数
- **WHEN** `limit` が1以上の整数でない
- **THEN** 400 とエラーの内容が返り、記事は返らない

### Requirement: 記事 API は決まった項目だけを返す
システムは `GET /api/articles` の各記事について、`id`・`sourceType`・`title`・`url`・`publishedAt`・`tags`・`isRead`・`isFavorite` だけを返さなければならない（SHALL）。

#### Scenario: 返す項目
- **WHEN** GitHub Trending を含む記事を取得する
- **THEN** 各記事は上の8項目だけを持ち、`bodyText` や内部の日時を含まない

### Requirement: 取得の状態を API で確認できる
システムは `GET /api/status` で、直近の取得の日時（`lastScrapedAt`、ISO 8601）と、失敗したソース名の一覧（`failed`）を返さなければならない（SHALL）。エラーの詳細は返さない（SHALL NOT）。

#### Scenario: 取得の記録がある
- **WHEN** 直近の取得で `ZENN` が失敗している
- **THEN** その日時と `failed: ["ZENN"]` が返る

#### Scenario: 取得の記録がない
- **WHEN** 取得を一度も実行していない
- **THEN** `lastScrapedAt: null` と空の `failed` が返る

#### Scenario: 記録を読めない
- **WHEN** DB から記録を読めない
- **THEN** 未取得とは区別して 500 が返る
