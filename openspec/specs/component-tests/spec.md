# component-tests Specification

## Purpose
React コンポーネントの表示と操作を、DB やサーバーを使わずに `npm test` で検証できる状態を保つ。

## Requirements

### Requirement: コンポーネントを操作するテストを実行できる
`npm test` は、ブラウザ相当の環境でコンポーネントを描画し、ユーザー操作を再現するテストを実行できなければならない（SHALL）。テストは DB や外部サービスに接続してはならない（SHALL NOT）。

#### Scenario: 既存のテストとの共存
- **WHEN** `npm test` を実行する
- **THEN** コンポーネントのテストと、node 環境の既存テストの両方が実行される

### Requirement: 既読・お気に入りの切替をテストする
`ArticleList` の切替は、API をモックした状態でテストできなければならない（SHALL）。

#### Scenario: 成功
- **WHEN** 切替ボタンを押し、API が更新後の記事を返す
- **THEN** 表示が切り替わったままになる

#### Scenario: 失敗
- **WHEN** 切替ボタンを押し、API がエラーを返す
- **THEN** 表示が元に戻る

### Requirement: ジャンル切替の URL 更新をテストする
`FilterBar` のジャンル切替は、画面遷移をモックした状態でテストできなければならない（SHALL）。

#### Scenario: ソースと状態を選んだ状態で切り替える
- **WHEN** `source` と `status` が指定された状態で別のジャンルを選ぶ
- **THEN** 遷移先の URL は `source` を含まず、`status` を保つ
