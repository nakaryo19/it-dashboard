## ADDED Requirements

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

## REMOVED Requirements

### Requirement: POST /api/scrape のユニットテスト
**Reason**: `POST /api/scrape` を廃止し、定期実行の窓口に置き換える。
**Migration**: 同じ観点のテストを、GET `/api/cron/scrape` のユニットテストに移す。
