# article-fetch Specification

## Purpose
1日1回の定期実行で Zenn・Qiita・GitHub Trending・Hacker News の記事と、JPCERT/CC・IPA・CISA KEV の脆弱性情報、AI・API連携の技術情報を取得し、DB に保存する。取得の窓口は秘密の値を持つ呼び出しだけを受け付け、結果は記録して画面に表示する。

## Requirements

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

### Requirement: 脆弱性情報を公開フィードから取得できる
システムは JPCERT/CC の RSS（新着情報全体）、IPA の重要なセキュリティ情報の RSS、CISA KEV の JSON から脆弱性情報を取得しなければならない（SHALL）。保存するのはフィードが提供する情報のみとし、リンク先の本文は取得してはならない（SHALL NOT）。

#### Scenario: JPCERT/CC の注意喚起
- **WHEN** JPCERT/CC の取得が実行される
- **THEN** 注意喚起（URL が `/at/` 配下）のタイトル・URL・日付が保存され、Weekly Report の項目は保存されない

#### Scenario: JPCERT/CC の CyberNewsFlash
- **WHEN** JPCERT/CC の取得が実行される
- **THEN** CyberNewsFlash（URL が `/newsflash/` 配下）のタイトル・URL・日付も保存される

#### Scenario: IPA の重要なセキュリティ情報
- **WHEN** IPA の取得が実行される
- **THEN** タイトル・URL・日付が保存され、同じ URL の項目は日付が最も新しい1件になる

#### Scenario: CISA KEV の直近分
- **WHEN** CISA KEV の取得が実行される
- **THEN** 追加日が直近30日以内の脆弱性が、CVE ID と名称をタイトル、NVD の詳細ページを URL、追加日を公開日、ベンダーと製品をタグ、概要を `bodyText` として保存される

#### Scenario: ランサムウェアでの悪用が確認されている
- **WHEN** KEV の項目の `knownRansomwareCampaignUse` が `Known` である
- **THEN** タグに「ランサムウェア悪用」が追加される

### Requirement: AI・API連携の技術情報を公開フィードから取得できる
システムは Zenn のトピック、公式ブログ・リリース情報のフィード、Qiita API v2 のタグ検索から記事を取得し、3分野のいずれかとして保存しなければならない（SHALL）。リンク先の本文は取得してはならない（SHALL NOT）。記事の多い Zenn トピックと Qiita の `MCP` タグは、評価のある記事に絞らなければならない（SHALL）。

#### Scenario: 記事の多い Zenn トピックは評価で絞る
- **WHEN** `mcp`・`llm`・`bedrock`・`anthropic`・`openai`・`claudecode`・`githubcopilot` のトピックを取得する
- **THEN** 週間ランキングのうち、いいねが3以上の記事だけが保存される

#### Scenario: Qiita の MCP タグは評価で絞る
- **WHEN** Qiita の `MCP` タグを取得する
- **THEN** 直近30日に投稿され、ストックが3以上の記事だけが保存される

#### Scenario: 記事の少ない情報源は絞らない
- **WHEN** `apigateway`・`kong`・`aigateway`・`mulesoft` の Zenn トピック、`Kong`・`APIGateway`・`MuleSoft` の Qiita タグ、公式フィードを取得する
- **THEN** いいねやストックの数にかかわらず保存される

#### Scenario: 分野と情報源の記録
- **WHEN** 対象のフィードから記事を取得する
- **THEN** フィードに対応する分野で保存され、情報源の名前がタグの先頭に入る

#### Scenario: 複数の分野に現れる記事
- **WHEN** 同じ URL が複数の分野のフィードに含まれる
- **THEN** AI Gateway・API、MCP・LLM、開発ツールの順に優先して1件になる

#### Scenario: 一部のフィードが失敗する
- **WHEN** 1つのフィードの取得が失敗する
- **THEN** 他のフィードの記事は保存され、レスポンスの失敗一覧に失敗したフィード名が含まれる

### Requirement: 一般の記事を AI・API連携へ移せる
システムは、「一般」として保存済みの記事が AI・API連携のフィードに現れたとき、その記事を該当の分野へ移さなければならない（SHALL）。既読とお気に入りの状態は保たなければならない（SHALL）。

#### Scenario: 保存済みの一般記事
- **WHEN** 「一般」に保存済みの URL が AI・API連携のフィードから取得される
- **THEN** 記事は該当の分野になり、「一般」には表示されず、既読とお気に入りは変わらない

#### Scenario: 移した後に一般のフィードだけに現れる
- **WHEN** AI・API連携の記事の URL が、一般のフィードからだけ取得される
- **THEN** 記事の分野は変わらない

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

### Requirement: 記事を確認した日時を記録する
システムは、取得した記事ごとに、最初に確認した日時と最後に確認した日時を記録しなければならない（SHALL）。同じ回の取得で保存する記事には、同じ日時を使う。最初に確認した日時は、後の取得で変えてはならない（SHALL NOT）。

#### Scenario: 新しい記事
- **WHEN** 保存されていない URL の記事を取得する
- **THEN** 最初の確認日時と最後の確認日時に、その取得の日時が入る

#### Scenario: 保存済みの記事
- **WHEN** 保存済みの URL の記事を再び取得する
- **THEN** 最後の確認日時だけが更新され、最初の確認日時、既読、お気に入りは変わらない

#### Scenario: 今回の取得に含まれない記事
- **WHEN** 保存済みの記事が今回の取得結果にない
- **THEN** その記事の確認日時は変わらない

### Requirement: 既存の記事に確認日時を設定する
システムは、この機能の導入前に保存した記事にも確認日時を設定しなければならない（SHALL）。最初の確認日時には保存した日時を、最後の確認日時には最後に更新した日時を使う。移行で記事、既読、お気に入りを失ってはならない（SHALL NOT）。

#### Scenario: 移行
- **WHEN** 記事が保存済みの DB にマイグレーションを適用する
- **THEN** 全記事に確認日時が入り、記事数、既読数、お気に入り数は適用前と同じである

### Requirement: 応答しない情報源を打ち切る
システムは、情報源への通信が本文の受信も含めて10秒以内に終わらないとき、その通信を打ち切らなければならない（SHALL）。打ち切った情報源は取得の失敗として記録し、他の情報源の記事は保存する。

#### Scenario: 応答しない情報源がある
- **WHEN** 1つの情報源が応答を返さない
- **THEN** その情報源は10秒で失敗になり、他の情報源の記事は保存される

#### Scenario: 本文の受信が途中で止まる
- **WHEN** 応答は始まったが、本文の受信が終わらない
- **THEN** 同じく10秒で失敗になる

#### Scenario: 失敗の表示
- **WHEN** 打ち切られた情報源がある
- **THEN** 他の失敗と同じように `ScrapeRun` に記録され、画面の「最終取得」に名前が表示される

### Requirement: Hacker News は取得できた記事を保存する
システムは、Hacker News の一部の記事を取得できないとき、取得できた記事を保存しなければならない（SHALL）。この場合は Hacker News を成功として扱う。全ての記事を取得できないときは失敗として扱う。

#### Scenario: 一部の記事を取得できない
- **WHEN** 上位の記事のうち1件が、エラー、タイムアウト、または削除済みの空の応答になる
- **THEN** 残りの記事は保存され、Hacker News は失敗に含まれない

#### Scenario: 全ての記事を取得できない
- **WHEN** 記事の一覧は取得できたが、個別の記事がすべてエラーになる
- **THEN** Hacker News は失敗として記録される

### Requirement: 一部の記事を保存できなくても残りを保存する
システムは、取得した記事の一部を保存できないとき、残りの記事を保存しなければならない（SHALL）。保存できなかった件数は、情報源ごとに取得の失敗として記録し、画面の「最終取得」に表示する。取得件数には、保存できた記事だけを数える。

#### Scenario: 1件の保存に失敗する
- **WHEN** Zenn の記事1件の保存が失敗する
- **THEN** 他の記事は保存され、失敗の一覧に「ZENN の保存（1件）」が含まれ、取得の日時と件数が記録される

#### Scenario: 全件の保存に失敗する
- **WHEN** DB に接続できないなどの理由で、すべての記事の保存が失敗する
- **THEN** 取得の窓口は 500 を返す

#### Scenario: 一度に実行する数
- **WHEN** 500件の記事を保存する
- **THEN** 同時に実行する保存は20件までである
