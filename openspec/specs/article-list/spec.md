# article-list Specification

## Purpose
取得済みの記事を一覧表示し、ソースと状態で絞り込めるようにする。フィルターの状態は URL の検索パラメータで管理し、記事がない場合の表示も扱う。

## Requirements

### Requirement: 取得済み記事を一覧表示できる
システムは取得済みの記事のうち、選択中のジャンルに属するものを一覧で表示しなければならない（SHALL）。各記事にはソース・タイトル・公開日・タグ・既読状態・お気に入り状態を表示する。GitHub Trending と CISA KEV の記事には、これらに加えて説明文（`bodyText`）を最大2行で表示する。Qiita の `bodyText` は全文であるため、一覧には表示しない（SHALL NOT）。

#### Scenario: 初期表示
- **WHEN** ユーザーがダッシュボードのトップページにアクセスする
- **THEN** 「一般」ジャンルの記事が公開日の降順で表示される

#### Scenario: 記事が0件のとき
- **WHEN** 選択中のジャンルの記事が1件もない状態でページにアクセスする
- **THEN** 「記事がありません。スクレイプボタンで取得してください」旨のメッセージが表示される

#### Scenario: GitHub Trending の説明文を表示する
- **WHEN** `bodyText` を持つ GitHub Trending または CISA KEV の記事が一覧に表示される
- **THEN** タイトルの下に説明文が最大2行で表示される

#### Scenario: 説明文がない、または他ソースの記事
- **WHEN** `bodyText` が NULL の記事、または Qiita など対象外のソースの記事が表示される
- **THEN** 説明文の領域は表示されない

### Requirement: ソースでフィルタリングできる
システムは指定されたソース種別の記事のみを表示できなければならない（SHALL）。フィルター状態は URL search params（`?source=`）で管理する。

#### Scenario: ソースフィルター適用
- **WHEN** ユーザーがソースフィルター（例: Zenn）を選択する
- **THEN** 選択したソースの記事のみが表示され、URL に `?source=zenn` が反映される

#### Scenario: フィルターなし（全件表示）
- **WHEN** ソースフィルターが選択されていない
- **THEN** 全ソースの記事が表示される

### Requirement: ステータスでフィルタリングできる
システムは既読・未読・お気に入りのステータスで記事を絞り込めなければならない（SHALL）。

#### Scenario: 未読フィルター
- **WHEN** ユーザーが「未読」フィルターを選択する
- **THEN** `isRead = false` の記事のみが表示される

#### Scenario: お気に入りフィルター
- **WHEN** ユーザーが「お気に入り」フィルターを選択する
- **THEN** `isFavorite = true` の記事のみが表示される

### Requirement: 表示しない本文をブラウザに送らない
記事を返すページと API は、説明文を表示するソース（GitHub Trending と CISA KEV）の記事を除き、`bodyText` の内容を含めてはならない（SHALL NOT）。

#### Scenario: 一覧と検索
- **WHEN** ページ、`/api/articles`、`/api/search` が Qiita の記事を返す
- **THEN** その記事の本文は応答に含まれない

#### Scenario: 説明文を表示するソース
- **WHEN** GitHub Trending または CISA KEV の記事を返す
- **THEN** `bodyText` が含まれ、説明文が表示される

#### Scenario: 既読・お気に入りの切替
- **WHEN** PATCH が更新後の記事を返す
- **THEN** 一覧と同じ条件で `bodyText` が含まれ、切替後も説明文の表示が変わらない
