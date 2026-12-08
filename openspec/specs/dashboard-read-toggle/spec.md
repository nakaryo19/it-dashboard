# dashboard-read-toggle Specification

## Purpose
記事タイトルのクリックによる既読化の画面上の振る舞いを定義する。楽観的更新の反映と、API が失敗した場合の取り消しも対象とする。

## Requirements

### Requirement: 記事タイトルクリックで未読記事が既読状態になる
未読の記事タイトルリンクをクリックすると、システムは `PATCH /api/articles/{id}/read` を呼び出し、楽観的にカードの表示を既読スタイルに更新しなければならない（SHALL）。

#### Scenario: タイトルクリック直後に楽観的更新でカードが既読スタイルになる
- **WHEN** 未読の記事タイトルリンクをユーザーがクリックする
- **THEN** カードの背景が白（`bg-white`）から薄いグレー（`bg-zinc-50`）に変わり、タイトルの文字色が `text-zinc-400` に変わる

#### Scenario: タイトルクリックで状態ボタンが「既読」表示になる
- **WHEN** 未読記事のタイトルリンクをユーザーがクリックする
- **THEN** カード右上の状態ボタンが「未読」から「既読」テキストに変わる

#### Scenario: APIが成功するとサーバーの応答で状態が確定する
- **WHEN** `PATCH /api/articles/{id}/read` が `{ isRead: true, ... }` を返す
- **THEN** カードの既読状態が維持される（楽観的更新が確定される）

#### Scenario: APIが失敗した場合は楽観的更新が取り消される
- **WHEN** `PATCH /api/articles/{id}/read` が 500 エラーを返す
- **THEN** カードが元の未読スタイルに戻る

### Requirement: 既読記事のタイトルクリックはAPIを呼び出さない
既読状態の記事タイトルリンクをクリックしても、システムは読み取りAPIを呼び出してはならない（SHALL NOT）。

#### Scenario: 既読記事のタイトルをクリックしてもAPIが呼ばれない
- **WHEN** すでに既読状態の記事タイトルをユーザーがクリックする
- **THEN** `PATCH /api/articles/{id}/read` へのリクエストが発生しない
