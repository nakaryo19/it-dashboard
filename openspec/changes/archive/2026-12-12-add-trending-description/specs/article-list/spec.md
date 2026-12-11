## MODIFIED Requirements

### Requirement: 取得済み記事を一覧表示できる
システムは取得済みの記事を一覧で表示しなければならない（SHALL）。各記事にはソース・タイトル・公開日・タグ・既読状態・お気に入り状態を表示する。GitHub Trending の記事には、これらに加えてリポジトリの説明文（`bodyText`）を最大2行で表示する。Qiita の `bodyText` は全文であるため、一覧には表示しない（SHALL NOT）。

#### Scenario: 初期表示
- **WHEN** ユーザーがダッシュボードのトップページにアクセスする
- **THEN** DB に保存されている全記事が公開日の降順で表示される

#### Scenario: 記事が0件のとき
- **WHEN** DB に記事が1件も存在しない状態でページにアクセスする
- **THEN** 「記事がありません。スクレイプボタンで取得してください」旨のメッセージが表示される

#### Scenario: GitHub Trending の説明文を表示する
- **WHEN** `bodyText` を持つ GitHub Trending の記事が一覧に表示される
- **THEN** タイトルの下に説明文が最大2行で表示される

#### Scenario: 説明文がない、または他ソースの記事
- **WHEN** `bodyText` が NULL の GitHub Trending 記事、または Qiita など GitHub Trending 以外の記事が表示される
- **THEN** 説明文の領域は表示されない
