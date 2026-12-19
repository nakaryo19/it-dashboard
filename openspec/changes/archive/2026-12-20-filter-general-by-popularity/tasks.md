# Tasks

## 1. Zenn（一般）をトレンド順にする

- [x] 1.1 `scrapeRankedZenn` を、トピックと並び順を引数に取れる共通の関数にして `zenn.ts` から使えるようにし、AI・API連携の既存テスト（`ai-feeds.test.ts`）が通ることを確かめる
- [x] 1.2 `scrapeZenn` を、トレンド順の API の1ページ目から、いいね3以上を保存する実装に置き換え、`zenn.test.ts` を書き換えて、絞り込み・取得失敗・タグなしを検証する

## 2. Qiita（一般）を評価で絞る

- [x] 2.1 Qiita の検索を、直近7日・ストック3以上・100件（1回）にし、`qiita.test.ts` で検索クエリと、本文の保存・正規化が従来どおりであることを検証する
- [x] 2.2 人気の記事フィードの取得を追加し、`utm_…` を取り除いた URL・タグなし・`bodyText` なしで保存されることを、テストで検証する（フィードは既存の `parseFeedItems` を使う）

## 3. 取得への組み込み

- [x] 3.1 `index.ts` で `Zenn(トレンド)`・`Qiita(人気の記事)`・`Qiita(ストック)` を別の取得として登録し、重複時に検索結果が優先されることと、1つが失敗しても他が保存されることを `scrape-all.test.ts` で検証する
- [x] 3.2 `README.md` の情報源の表と説明を更新し、記載が実装と一致することを確かめる
- [x] 3.3 DB に書き込まずに実装を実行し、Zenn・Qiita それぞれの取得件数と、いいね・ストックの条件を満たしていることを確かめる

## 4. 確認

- [x] 4.1 `npm run lint`、`npx tsc --noEmit`、`npm test`、`npm run test:e2e`、`npm run build`、`npx openspec validate --all --strict` が通ることを確かめる

## Workflow follow-up

- PR をマージして本番のデプロイが成功したあと、削除の前に、対象の件数（Zenn・Qiita、既読・お気に入りを除く）を本番 DB から読み取りで確認し、ユーザーに示して承認を得る
- 承認後に `DELETE FROM "Article" WHERE "sourceType" IN ('ZENN','QIITA') AND NOT "isRead" AND NOT "isFavorite"` を本番 DB で実行し、削除件数と、残った既読・お気に入りの件数を確認する
- 削除の直後に取得を手動で実行して取り直し、本番の一覧で Zenn・Qiita の件数と、評価のない記事が混ざっていないことを確かめる
- 翌朝の定期実行後、「最終取得」が更新され、失敗したソースがないことを確かめる
