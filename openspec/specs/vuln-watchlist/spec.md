# vuln-watchlist Specification

## Purpose
自分の技術スタックに関わる脆弱性を見落とさないように、該当する記事を目立たせ、無関係な項目を通常の一覧から外す。

## Requirements

### Requirement: ウォッチリストに該当する脆弱性を判定する
システムは脆弱性ジャンルの記事について、タイトルとタグに PHP、Node.js、Laravel、Symfony、React、Next.js、Vue.js、NestJS、Hono、AWS、Docker、Terraform、PostgreSQL、MySQL、nginx のいずれかが含まれるかを判定しなければならない（SHALL）。大文字と小文字は区別しない。別の英単語の一部は該当にしない（SHALL NOT）。該当した名前はカードに表示する。

#### Scenario: 日本語の中の製品名
- **WHEN** タイトルが「PHPにおける複数の脆弱性」の記事を取得する
- **THEN** PHP に該当し、カードに PHP と表示される

#### Scenario: タグの製品名
- **WHEN** タグに `Next.js` を含む CISA KEV の記事を取得する
- **THEN** Next.js に該当する

#### Scenario: 単語の一部
- **WHEN** タイトルが「Reactor の脆弱性」「phpMyAdmin の脆弱性」である
- **THEN** React にも PHP にも該当しない

#### Scenario: 保存済みの記事とウォッチリストの変更
- **WHEN** 導入前に保存した記事がある状態や、ウォッチリストを変えた後に、取得を実行する
- **THEN** フィードに含まれない記事も含めて、判定が現在のウォッチリストに揃う

### Requirement: 直近の該当記事を先頭に表示する
システムは脆弱性ジャンルの一覧で、公開から7日以内の該当記事を、他の記事より前に表示しなければならない（SHALL）。それぞれの中では新しい順とする。ソースと状態の絞り込み、ページ送りでも、重複や抜けがあってはならない（SHALL NOT）。

#### Scenario: 直近の該当記事
- **WHEN** 3日前の PHP の記事と、今日の該当しない記事がある
- **THEN** PHP の記事が先に表示される

#### Scenario: 7日を過ぎた該当記事
- **WHEN** 該当記事の公開から8日経っている
- **THEN** 先頭に固定されず、日付順の位置に表示される

#### Scenario: ページをまたぐ
- **WHEN** 記事が2ページ以上ある
- **THEN** 全ページを通して、各記事は1回だけ表示される

### Requirement: CISA KEV は関係する項目だけを通常表示する
システムは一覧と `/api/articles` で、CISA KEV の記事のうち、ウォッチリストに該当せずランサムウェア悪用もないものを除かなければならない（SHALL）。既読とお気に入りは除いてはならない（SHALL NOT）。URL の `kev=all` で全件を表示する。検索には適用しない。

#### Scenario: 無関係な項目
- **WHEN** 該当もランサムウェア悪用もない未読の KEV がある
- **THEN** 通常の一覧、件数、ページ数に含まれない

#### Scenario: 表示する項目
- **WHEN** KEV が該当する、ランサムウェア悪用がある、既読である、お気に入りである、のいずれかである
- **THEN** 通常の一覧に表示される

#### Scenario: 全件に切り替える
- **WHEN** 脆弱性ジャンルで「KEV をすべて表示」を選ぶ
- **THEN** URL に `kev=all` が入り、1ページ目に戻って全ての KEV が表示される
