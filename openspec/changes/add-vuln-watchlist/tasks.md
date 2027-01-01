# Tasks

## 1. 取得と判定

- [x] 1.1 `lib/scrapers/jpcert.ts` を `jpcert-all.rdf` にし、`/at/` と `/newsflash/` を残す。`__tests__/scrapers/jpcert.test.ts` で両方が残り、Weekly Report やイベントが除かれることを確認する
- [x] 1.2 `lib/watchlist.ts` を追加する。テストで、全ての名前の一致、日本語への隣接、タグの一致、単語の一部（Reactor、phpMyAdmin）の不一致を確認する
- [x] 1.3 `Article` に `watchTerms` を追加し、マイグレーション SQL を作る。`npx prisma generate` と `npx tsc --noEmit` が通ることを確認する
- [x] 1.4 `lib/run-scrape.ts` で取得の最後に脆弱性の全記事を判定し直す。テストで、変わった行だけの更新、フィードにない記事の更新、他ジャンルを触らないことを確認する

## 2. 一覧と画面

- [x] 2.1 `lib/articles.ts` に KEV の除外を追加する。テストで、spec の表示・非表示の条件、`kev=all`、検索に適用しないことを確認する
- [x] 2.2 脆弱性ジャンルの先頭固定を追加する。テストで、7日の境界と、固定分がページをまたぐ場合の `skip`・`take` を確認する
- [x] 2.3 ページと `/api/articles` に `kev` を渡し、API のテストを更新する
- [x] 2.4 フィルターバーに「KEV をすべて表示」を追加し（脆弱性ジャンルのみ）、記事カードに該当名を表示する。コンポーネントのテストで、URL の更新、`page` の解除、表示を確認する

## 3. 統合確認

- [x] 3.1 `npm run lint`、`npm test`、`npx tsc --noEmit`、`node scripts/check-constraints.mjs`、`npx openspec validate --all --strict` が通ることを確認する
- [x] 3.2 本番から作った Neon ブランチにマイグレーションを適用し、取得を実行して、CyberNewsFlash が保存されること、該当記事の一覧に誤りがないこと、脆弱性ジャンルの1ページ目と `kev=all` の表示を確認する
- [x] 3.3 同じ DB で `npm run test:e2e` が通ることを確認する

## Workflow follow-up

- 本番 DB にマイグレーションを適用してからマージし、デプロイ後に取得を1回実行する（人が実行する）
- change を archive する
