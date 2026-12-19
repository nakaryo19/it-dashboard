# Spec Delta

## MODIFIED Requirements

### Requirement: 各ソースから記事メタデータを取得できる
システムは以下の方法で各ソースから記事を取得しなければならない（SHALL）。
- Zenn: トレンド順の API
- Qiita: 公式の「人気の記事」フィードと、API v2 の検索
- GitHub Trending: HTML スクレイピング
- Hacker News: Firebase REST API

Qiita の API v2 の検索結果については、記事メタデータに加えて **API v2 が返す記事本文（`body`）を取得し、`Article.bodyText` に保存する**。「人気の記事」フィードの抜粋は保存しない（SHALL NOT）。GitHub Trending については、**リポジトリの説明文を取得し、`Article.bodyText` に保存する**。他ソースについては、規約上取得が許容される範囲（RSS の要約など）に留め、本文の全文スクレイピングは行わない（SHALL NOT）。GitHub Trending でもリポジトリの README は取得しない（SHALL NOT）。

#### Scenario: Zenn RSS フィード取得
- **WHEN** Zenn ソースのスクレイピングが実行される
- **THEN** RSS ではなく、トレンド順の API から記事のタイトル・URL・公開日が取得される

#### Scenario: Qiita API 取得
- **WHEN** Qiita ソースのスクレイピングが実行される
- **THEN** Qiita API v2 の検索結果のタイトル・URL・公開日・タグに加えて記事本文が取得され、`bodyText` に保存される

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

## ADDED Requirements

### Requirement: 一般の Zenn・Qiita は評価のある記事に絞る
システムは、「一般」ジャンルの Zenn と Qiita から、評価のある記事だけを保存しなければならない（SHALL）。新着をそのまま保存してはならない（SHALL NOT）。Qiita は人気の記事フィードと、評価で絞った検索を併用し、同じ記事は1件にまとめる。

#### Scenario: Zenn はいいねで絞る
- **WHEN** Zenn（一般）を取得する
- **THEN** トレンド順の記事のうち、いいねが3以上の記事だけが保存される

#### Scenario: Qiita の人気の記事
- **WHEN** Qiita の人気の記事フィードを取得する
- **THEN** フィードの記事が保存され、URL の計測用パラメーターは取り除かれ、フィードの抜粋は `bodyText` に保存されない

#### Scenario: Qiita はストックで絞る
- **WHEN** Qiita の検索で記事を取得する
- **THEN** 直近7日に投稿され、ストックが3以上の記事だけが保存される

#### Scenario: 同じ記事が人気の記事と検索の両方に現れる
- **WHEN** 同じ記事が Qiita の人気の記事フィードと検索結果の両方に含まれる
- **THEN** 1件にまとめて保存され、タグと本文のある検索結果の情報が使われる

#### Scenario: 一部の取得が失敗する
- **WHEN** Zenn のトレンド、Qiita の人気の記事、Qiita の検索のいずれかの取得が失敗する
- **THEN** 他の記事は保存され、失敗した取得の名前がレスポンスの失敗一覧と画面の「最終取得」に表示される
