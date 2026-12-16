# api-route-tests Specification

## Purpose
API Route を Prisma のモック環境でユニットテストできる状態を保つ。API Route の正常系と異常系を DB なしで検証し、リグレッションを検出できるようにする。

## Requirements

### Requirement: GET /api/articles のユニットテスト
`/api/articles` の GET ハンドラーは Prisma をモックした環境でテストできなければならない（SHALL）。

#### Scenario: 正常系 - 全記事を返す
- **WHEN** prisma.article.findMany がモック記事配列を返す状態でクエリパラメータなしの GET リクエストを送る
- **THEN** レスポンスのステータスが 200、モック記事配列が JSON で返る

#### Scenario: source フィルターが DB クエリに反映される
- **WHEN** `?source=ZENN` クエリパラメータ付きで GET リクエストを送る
- **THEN** prisma.article.findMany が `{ where: { sourceType: "ZENN" } }` を含む引数で呼ばれる

#### Scenario: status=unread フィルターが DB クエリに反映される
- **WHEN** `?status=unread` クエリパラメータ付きで GET リクエストを送る
- **THEN** prisma.article.findMany が `{ where: { isRead: false } }` を含む引数で呼ばれる

### Requirement: PATCH /api/articles/[id]/read のユニットテスト
`/api/articles/[id]/read` の PATCH ハンドラーは Prisma をモックした環境でテストできなければならない（SHALL）。

#### Scenario: 正常系 - isRead をトグルできる
- **WHEN** prisma.article.findUnique が `isRead: false` の記事を返す状態で PATCH リクエストを送る
- **THEN** prisma.article.update が `{ data: { isRead: true } }` で呼ばれ、ステータス 200 が返る

#### Scenario: 異常系 - 存在しない id の場合 404 を返す
- **WHEN** prisma.article.findUnique が null を返す状態で PATCH リクエストを送る
- **THEN** レスポンスのステータスが 404

### Requirement: PATCH /api/articles/[id]/favorite のユニットテスト
`/api/articles/[id]/favorite` の PATCH ハンドラーは Prisma をモックした環境でテストできなければならない（SHALL）。

#### Scenario: 正常系 - isFavorite をトグルできる
- **WHEN** prisma.article.findUnique が `isFavorite: false` の記事を返す状態で PATCH リクエストを送る
- **THEN** prisma.article.update が `{ data: { isFavorite: true } }` で呼ばれ、ステータス 200 が返る

#### Scenario: 異常系 - 存在しない id の場合 404 を返す
- **WHEN** prisma.article.findUnique が null を返す状態で PATCH リクエストを送る
- **THEN** レスポンスのステータスが 404

### Requirement: GET /api/cron/scrape のユニットテスト
定期実行の窓口は、Prisma と取得処理をモックした環境でテストできなければならない（SHALL）。

#### Scenario: 正常系 - 取得の実行と記録
- **WHEN** 正しい `CRON_SECRET` つきで GET し、scrapeAll がモック記事を返す
- **THEN** レスポンスのステータスが 200、`count`・`success` が含まれ、結果が記録される

#### Scenario: 異常系 - 秘密の値がない、または未設定
- **WHEN** `Authorization` がない、値が違う、または `CRON_SECRET` が未設定で GET する
- **THEN** ステータスが 401 で、取得は実行されない

### Requirement: 既読・お気に入りの PATCH は所有者だけを許可する
`/api/articles/{id}/read` と `/api/articles/{id}/favorite` の PATCH は、所有者の Cookie の有無でテストできなければならない（SHALL）。

#### Scenario: 閲覧者の呼び出し
- **WHEN** 所有者の Cookie がないリクエストで PATCH する
- **THEN** ステータスが 403 で、記事は更新されない
