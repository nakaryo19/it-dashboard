# article-fetch Specification

## Purpose
手動操作で Zenn・Qiita・GitHub Trending・Hacker News の記事と、JPCERT/CC・IPA・CISA KEV の脆弱性情報を取得し、DB に保存する。

## Requirements

### Requirement: ユーザーが手動でスクレイピングを実行できる
システムは POST `/api/scrape` リクエストを受け取ったとき、設定済み全ソース（Zenn・Qiita・GitHub Trending・Hacker News・JPCERT/CC・IPA・CISA KEV）から記事メタデータを取得し、DB に保存または更新（upsert）しなければならない（SHALL）。

#### Scenario: 全ソースのスクレイピング成功
- **WHEN** ユーザーがスクレイプボタンをクリックし POST `/api/scrape` が送信される
- **THEN** 各ソースから記事が取得され、`Article` テーブルに upsert され、取得件数を含む成功レスポンスが返る

#### Scenario: 一部ソースが失敗する
- **WHEN** POST `/api/scrape` が実行され、1つ以上のソースでネットワークエラーが発生する
- **THEN** 失敗したソースはスキップされ、成功したソースの記事は保存され、レスポンスに成功・失敗ソースの内訳が含まれる

#### Scenario: URL 重複記事の取り込み
- **WHEN** 既に DB に存在する URL の記事が再取得される
- **THEN** 既存レコードが更新（upsert）され、重複レコードは作成されない

#### Scenario: 1回の取得内で URL が重複する
- **WHEN** 同じ URL の記事が、1つのフィード内または複数ソースから複数件取得される
- **THEN** 1件にまとめて保存され、取得処理はエラーにならない

### Requirement: 各ソースから記事メタデータを取得できる
システムは以下の方法で各ソースから記事を取得しなければならない（SHALL）。
- Zenn: RSS フィード解析
- Qiita: API v2 エンドポイント
- GitHub Trending: HTML スクレイピング
- Hacker News: Firebase REST API

Qiita については、記事メタデータに加えて **API v2 が返す記事本文（`body`）を取得し、`Article.bodyText` に保存する**。GitHub Trending については、**リポジトリの説明文を取得し、`Article.bodyText` に保存する**。他ソースについては、規約上取得が許容される範囲（RSS の要約など）に留め、本文の全文スクレイピングは行わない（SHALL NOT）。GitHub Trending でもリポジトリの README は取得しない（SHALL NOT）。

#### Scenario: Zenn RSS フィード取得
- **WHEN** Zenn ソースのスクレイピングが実行される
- **THEN** RSS フィードから最新記事のタイトル・URL・公開日・タグが取得される

#### Scenario: Qiita API 取得
- **WHEN** Qiita ソースのスクレイピングが実行される
- **THEN** Qiita API v2 から最新記事のタイトル・URL・公開日・タグに加えて記事本文が取得され、`bodyText` に保存される

#### Scenario: GitHub Trending HTML スクレイピング
- **WHEN** GitHub Trending ソースのスクレイピングが実行される
- **THEN** GitHub Trending ページから当日のリポジトリ名・URL・言語に加えて説明文が取得され、説明文は `bodyText` に保存される

#### Scenario: GitHub Trending の説明文を正規化する
- **WHEN** リポジトリの説明文に HTML タグ（絵文字要素など）・HTML エンティティ・連続する空白や改行が含まれる
- **THEN** タグは除去され、エンティティはデコードされ、空白は1つに正規化された文字列が `bodyText` に保存される

#### Scenario: GitHub Trending の説明文がないリポジトリ
- **WHEN** 説明文のないリポジトリが含まれる、または説明文が空になる
- **THEN** そのリポジトリの `bodyText` は設定されず（既存値は保持される）、記事メタデータの保存は正常に完了する

#### Scenario: Hacker News API 取得
- **WHEN** HN Firebase API から Top Stories の上位記事が取得される
- **THEN** タイトル・URL が保存され、`bodyText` は NULL のままとなる

#### Scenario: 本文取得に失敗しても記事保存は継続する
- **WHEN** Qiita 記事の本文が空、または想定外の形式で返される
- **THEN** `bodyText` は NULL として保存され、記事メタデータの保存は正常に完了する

### Requirement: 脆弱性情報を公開フィードから取得できる
システムは JPCERT/CC の RSS、IPA の重要なセキュリティ情報の RSS、CISA KEV の JSON から脆弱性情報を取得しなければならない（SHALL）。保存するのはフィードが提供する情報のみとし、リンク先の本文は取得してはならない（SHALL NOT）。

#### Scenario: JPCERT/CC の注意喚起
- **WHEN** JPCERT/CC の取得が実行される
- **THEN** 注意喚起（URL が `/at/` 配下）のタイトル・URL・日付が保存され、Weekly Report の項目は保存されない

#### Scenario: IPA の重要なセキュリティ情報
- **WHEN** IPA の取得が実行される
- **THEN** タイトル・URL・日付が保存され、同じ URL の項目は日付が最も新しい1件になる

#### Scenario: CISA KEV の直近分
- **WHEN** CISA KEV の取得が実行される
- **THEN** 追加日が直近30日以内の脆弱性が、CVE ID と名称をタイトル、NVD の詳細ページを URL、追加日を公開日、ベンダーと製品をタグ、概要を `bodyText` として保存される

#### Scenario: ランサムウェアでの悪用が確認されている
- **WHEN** KEV の項目の `knownRansomwareCampaignUse` が `Known` である
- **THEN** タグに「ランサムウェア悪用」が追加される
