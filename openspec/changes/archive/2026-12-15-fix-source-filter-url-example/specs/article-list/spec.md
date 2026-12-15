## MODIFIED Requirements

### Requirement: ソースでフィルタリングできる
システムは指定されたソース種別の記事のみを表示できなければならない（SHALL）。フィルター状態は URL search params（`?source=`）で管理する。

#### Scenario: ソースフィルター適用
- **WHEN** ユーザーがソースフィルター（例: Zenn）を選択する
- **THEN** 選択したソースの記事のみが表示され、URL に `?source=ZENN` が反映される

#### Scenario: フィルターなし（全件表示）
- **WHEN** ソースフィルターが選択されていない
- **THEN** 全ソースの記事が表示される
