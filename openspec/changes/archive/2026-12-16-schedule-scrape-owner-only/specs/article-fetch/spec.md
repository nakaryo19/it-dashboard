## ADDED Requirements

### Requirement: 記事を1日1回の定期実行で取得する
システムは、定期実行の窓口（GET `/api/cron/scrape`）が呼ばれたとき、設定済み全ソース（Zenn・Qiita・GitHub Trending・Hacker News・JPCERT/CC・IPA・CISA KEV と、AI・API連携の各フィード）から記事メタデータを取得し、DB に保存または更新（upsert）しなければならない（SHALL）。Vercel の定期実行で1日1回呼び出す。

#### Scenario: 全ソースの取得成功
- **WHEN** 正しい `CRON_SECRET` つきで窓口が呼ばれる
- **THEN** 各ソースから記事が取得され、`Article` テーブルに upsert され、取得件数を含む成功レスポンスが返る

#### Scenario: 一部ソースが失敗する
- **WHEN** 取得の実行中に、1つ以上のソースでネットワークエラーが発生する
- **THEN** 失敗したソースはスキップされ、成功したソースの記事は保存され、レスポンスに成功・失敗ソースの内訳が含まれる

#### Scenario: URL 重複記事の取り込み
- **WHEN** 既に DB に存在する URL の記事が再取得される
- **THEN** 既存レコードが更新（upsert）され、重複レコードは作成されない

#### Scenario: 1回の取得内で URL が重複する
- **WHEN** 同じ URL の記事が、1つのフィード内または複数ソースから複数件取得される
- **THEN** 1件にまとめて保存され、取得処理はエラーにならない

### Requirement: 取得の窓口は秘密の値を持つ呼び出しだけを受け付ける
システムは、定期実行の窓口を `Authorization: Bearer <CRON_SECRET>` つきの呼び出しだけに許可しなければならない（SHALL）。`CRON_SECRET` が未設定の場合は、すべての呼び出しを拒否しなければならない（SHALL）。誰でも呼べる取得の窓口（`POST /api/scrape`）は提供してはならない（SHALL NOT）。

#### Scenario: 秘密の値がない
- **WHEN** `Authorization` がない、または値が違う呼び出しがある
- **THEN** 401 が返り、取得は実行されない

#### Scenario: CRON_SECRET が未設定
- **WHEN** `CRON_SECRET` が設定されていない環境で窓口が呼ばれる
- **THEN** 401 が返り、取得は実行されない

### Requirement: 取得の結果を記録する
システムは、取得を実行するたびに、日時・件数・失敗したソース名を `ScrapeRun` として記録しなければならない（SHALL）。

#### Scenario: 失敗を含む取得
- **WHEN** 取得が一部のソースの失敗で終わる
- **THEN** 日時、件数、失敗したソース名が記録される

## REMOVED Requirements

### Requirement: ユーザーが手動でスクレイピングを実行できる
**Reason**: 誰でも押せるボタンと `POST /api/scrape` は、連打で無料枠を使い切られるおそれがある。
**Migration**: 1日1回の定期実行に移す。手動で実行するときは、定期実行の窓口を `CRON_SECRET` つきで呼ぶ。
