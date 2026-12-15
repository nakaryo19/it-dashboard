## ADDED Requirements

### Requirement: AI・API連携のスクレイパーのユニットテスト
AI・API連携のフィード取得は、fetch をモックした環境でテストできなければならない（SHALL）。

#### Scenario: 正常系
- **WHEN** RSS、Atom、Qiita API の応答をモックして取得する
- **THEN** 分野・タイトル・URL・公開日・情報源のタグが正しくマッピングされている

#### Scenario: 評価による絞り込み
- **WHEN** いいねが基準未満の記事を含む Zenn の応答をモックして取得する
- **THEN** 基準未満の記事は含まれない

#### Scenario: 異常系
- **WHEN** fetch が HTTP エラーを返すようモックして取得する
- **THEN** 失敗したフィードがエラーになる
