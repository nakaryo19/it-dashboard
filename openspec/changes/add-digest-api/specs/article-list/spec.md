# Spec Delta

## MODIFIED Requirements

### Requirement: 表示しない本文をブラウザに送らない
記事を返すページと API は、説明文を表示するソース（GitHub Trending と CISA KEV）の記事を除き、`bodyText` の内容を含めてはならない（SHALL NOT）。

#### Scenario: 一覧と検索
- **WHEN** ページ、`/api/articles`、`/api/search` が Qiita の記事を返す
- **THEN** その記事の本文は応答に含まれない

#### Scenario: 説明文を表示するソース
- **WHEN** ページまたは `/api/search` が GitHub Trending または CISA KEV の記事を返す
- **THEN** `bodyText` が含まれ、説明文が表示される

#### Scenario: 既読・お気に入りの切替
- **WHEN** PATCH が更新後の記事を返す
- **THEN** 一覧と同じ条件で `bodyText` が含まれ、切替後も説明文の表示が変わらない

#### Scenario: 記事 API
- **WHEN** `/api/articles` が GitHub Trending または CISA KEV の記事を返す
- **THEN** `bodyText` は含まれない
