# Spec Delta

## ADDED Requirements

### Requirement: 記事の評価値を保存する
システムは、情報源が次の評価値を返すとき、記事に値と単位を保存しなければならない（SHALL）。値と単位は必ず組で保存する。AI・API連携の分野に入る Zenn と Qiita の記事も同じ扱いとする。

- Zenn の記事一覧 API: いいね
- Qiita API: ストック
- Hacker News: ポイント
- GitHub Trending: 今日のスター増加数

#### Scenario: 各情報源の評価値
- **WHEN** GitHub Trending のページに「1,564 stars today」と書かれたリポジトリを取得する
- **THEN** 値 1564 と、今日のスター増加数を表す単位が保存される

#### Scenario: 再び取得する
- **WHEN** いいね 10 で保存した Zenn の記事を、いいね 25 で再び取得する
- **THEN** 値が 25 に変わる

#### Scenario: 別の情報源で再び見つかる
- **WHEN** GitHub Trending で保存したリポジトリが、翌日は Hacker News だけに 80 ポイントで載る
- **THEN** 値は 80、単位はポイントになり、スター増加数としては扱われない

### Requirement: 評価値が取れなくても記事を保存する
システムは、評価値がない、または0以上の整数として読めない記事も保存しなければならない（SHALL）。そのことを取得の失敗として扱ってはならない（SHALL NOT）。保存済みの評価値がある記事では、その値と単位を残す。

#### Scenario: 評価値を読み取れない
- **WHEN** GitHub Trending のページから、今日のスター増加数の表記がなくなる
- **THEN** リポジトリは評価値なしで保存され、失敗の一覧に GitHub Trending は含まれない

#### Scenario: 評価値のないフィードだけに載る
- **WHEN** ストック 12 で保存した Qiita の記事が、次の取得では人気の記事フィードだけに載る
- **THEN** ストック 12 が残る
