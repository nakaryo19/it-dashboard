# Spec Delta

## MODIFIED Requirements

### Requirement: 一覧は公開日時か最初の確認日時の新しい順に並べる
システムは一覧と `/api/articles` の記事を、公開日時の降順に並べなければならない（SHALL）。ただし脆弱性ジャンルでは、`vuln-watchlist` の先頭固定を先に適用する。公開日時のない記事は、最初に確認した日時を公開日時の代わりに使う。公開日時がないことを理由に、先頭や末尾へまとめてはならない（SHALL NOT）。

#### Scenario: 公開日時のない記事が混ざる
- **WHEN** 昨日最初に確認した GitHub Trending の記事と、今日公開の Zenn の記事、3日前公開の Qiita の記事がある
- **THEN** Zenn、GitHub Trending、Qiita の順に表示される

#### Scenario: 古い記事を再び確認する
- **WHEN** 公開日時が1か月前の記事が、今日の取得でもフィードに含まれる
- **THEN** その記事の位置は公開日時のまま変わらない
