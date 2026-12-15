# article-genre Specification

## Purpose
ソースを「一般」「脆弱性」「AI・API連携」のジャンルに分け、ジャンルを切り替えて記事を表示できるようにする。選択は URL の検索パラメータで管理し、絞り込みの選択肢（ソースまたは分野）もジャンルに合わせる。

## Requirements

### Requirement: ソースはいずれか1つのジャンルに属する
システムは各ソースを1つのジャンルに分類しなければならない（SHALL）。「一般」は Zenn・Qiita・GitHub Trending・Hacker News、「脆弱性」は JPCERT/CC・IPA・CISA KEV、「AI・API連携」は AI Gateway・API、MCP・LLM、開発ツールの3分野とする。

#### Scenario: ジャンルごとの記事表示
- **WHEN** ユーザーが「脆弱性」ジャンルを表示する
- **THEN** JPCERT/CC・IPA・CISA KEV の記事のみが表示される

#### Scenario: AI・API連携の記事表示
- **WHEN** ユーザーが「AI・API連携」ジャンルを表示する
- **THEN** 3分野の記事のみが表示され、各記事には分野と情報源（Zenn、Qiita、公式ブログ名）が表示される

### Requirement: ジャンルを切り替えられる
システムは「一般」「脆弱性」「AI・API連携」の切替を表示し、選択を URL の `genre` パラメータで管理しなければならない（SHALL）。`genre` がない、または未知の値の場合は「一般」を表示する。

#### Scenario: 初期表示
- **WHEN** ユーザーが `genre` パラメータなしでトップページにアクセスする
- **THEN** 「一般」が選択され、脆弱性ソースの記事は表示されない

#### Scenario: 脆弱性への切替
- **WHEN** ユーザーが「脆弱性」を選択する
- **THEN** URL に `genre=vuln` が含まれ、ソースの選択肢が「すべて・JPCERT/CC・IPA・CISA KEV」になる

#### Scenario: AI・API連携への切替
- **WHEN** ユーザーが「AI・API連携」を選択する
- **THEN** URL に `genre=ai` が含まれ、絞り込みの選択肢が「すべて・AI Gateway・API・MCP・LLM・開発ツール」になる

#### Scenario: 切替時のフィルター
- **WHEN** ソースと状態を選択した状態でジャンルを切り替える
- **THEN** `source` は解除され、`status` は保持される

#### Scenario: ジャンルに属さないソース指定
- **WHEN** URL の `source` が選択中のジャンルに属さない
- **THEN** `source` の指定は無視され、選択中のジャンルの全記事が表示される
