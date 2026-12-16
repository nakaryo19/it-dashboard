# owner-access Specification

## Purpose
所有者をキーつきの URL と Cookie で識別し、既読・お気に入りの変更を所有者だけに限定する。記事の閲覧は、識別なしで誰でもできる状態を保つ。

## Requirements

### Requirement: 所有者をキーつきの URL で識別する
システムは、環境変数 `OWNER_KEY` と一致する `key` パラメータつきでアクセスされたとき、その端末を所有者として識別する Cookie を発行し、`key` を除いた URL へ移動させなければならない（SHALL）。Cookie には `OWNER_KEY` そのものを入れてはならない（SHALL NOT）。

#### Scenario: 正しいキー
- **WHEN** `/?key=<OWNER_KEY>` を開く
- **THEN** 約1年有効な所有者の Cookie が設定され、`key` を除いた URL に移動する

#### Scenario: 間違ったキー
- **WHEN** 一致しない `key` を付けて開く
- **THEN** Cookie は設定されず、閲覧者として表示される

#### Scenario: キーが未設定の環境
- **WHEN** `OWNER_KEY` が未設定である
- **THEN** 開発環境では全員が所有者として扱われ、本番環境では全員が閲覧者として扱われる

### Requirement: 既読・お気に入りの変更は所有者だけができる
システムは `PATCH /api/articles/{id}/read` と `PATCH /api/articles/{id}/favorite` を、所有者の Cookie があるリクエストだけに許可しなければならない（SHALL）。閲覧者には、状態を表示するだけで、変更の操作を提供してはならない（SHALL NOT）。

#### Scenario: 閲覧者の API 呼び出し
- **WHEN** 所有者の Cookie がないリクエストが PATCH を呼ぶ
- **THEN** 403 が返り、記事は更新されない

#### Scenario: 閲覧者の画面
- **WHEN** 閲覧者が記事一覧を開く
- **THEN** 既読とお気に入りの状態は表示されるが、切替のボタンは操作できず、タイトルをクリックしても既読にならない

#### Scenario: 所有者の画面
- **WHEN** 所有者が記事一覧を開く
- **THEN** これまでどおり、既読とお気に入りを切り替えられる

### Requirement: 閲覧は誰でもできる
システムは、記事の閲覧、ジャンルの切替、絞り込み、ページ送りを、所有者の識別なしで提供しなければならない（SHALL）。

#### Scenario: 閲覧者の閲覧
- **WHEN** 所有者の Cookie がないままトップページを開く
- **THEN** 記事一覧、絞り込み、ページ送りが使える
