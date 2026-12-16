# Proposal

## Why

公開しているアプリには、誰でも押せる「記事を取得」ボタンと、誰でも呼べる `POST /api/scrape` がある。連打されると、外部サイトへのアクセスが増え、Vercel と Neon の無料枠を使い切って、アプリが止まるおそれがある。既読・お気に入りの切替も、閲覧者が書き換えられる。

作品として他の人にも見てもらう前提なので、閲覧は誰でも可能なまま、書き込みだけを所有者に限定する。

## What Changes

- 記事の取得を、1日1回の定期実行に移す。画面の「記事を取得」ボタンと `POST /api/scrape` は廃止する。
- 定期実行の窓口は、`CRON_SECRET` を持つ呼び出しだけを受け付ける。手動で実行したいときも、同じ窓口を秘密の値つきで呼ぶ。
- 取得の結果（日時、件数、失敗したソース）を DB に記録し、画面に「最終取得」として表示する。
- 既読・お気に入りの切替は、所有者だけに限定する。所有者は、キーつきの URL を端末ごとに1回開いて識別する（Cookie は約1年有効）。閲覧者には、状態の表示だけを見せる。
- `AGENTS.md` の Phase C から「記事取得の自動化」だけを切り出して実施済みにする（AI ダイジェストは保留のまま）。

## Capabilities

### New Capabilities
- `owner-access`: 所有者の識別と、書き込みの制限。

### Modified Capabilities
- `article-fetch`: 手動実行を廃止し、定期実行と取得結果の記録を追加する。
- `article-list`: 最終取得の表示を追加する。
- `dashboard-scrape-button`: 取得ボタンの廃止（要件をすべて削除する）。
- `api-route-tests`: 対象を `POST /api/scrape` から定期実行の窓口に変える。

## Impact

- コード: `app/api/cron/scrape/route.ts`（新規）、`app/api/scrape/route.ts`・`ScrapeButton`（削除）、`lib/` に取得処理と所有者の判定、ルート直下に `proxy.ts`、`ArticleCard`・`ArticleList`・`page.tsx`、`app/api/articles/[id]/{read,favorite}/route.ts`、`vercel.json`
- DB: `ScrapeRun` テーブルの追加（作成のみ。既存のコードは影響を受けない）。
- 環境変数: Vercel に `CRON_SECRET` と `OWNER_KEY` を設定する（無料）。
- 費用: 追加なし。Vercel の Hobby プランの定期実行（1日1回）の範囲内。
- 範囲外: 閲覧の制限、検索エンジンへの非公開設定、取得の間隔の変更（1日1回より多くは、Hobby プランでは不可）。
