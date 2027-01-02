# Tasks

## 1. 保存

- [x] 1.1 `prisma/schema.prisma` に enum と2つの列を追加し、マイグレーション SQL を作る。`prisma migrate diff` でずれがないことを確認する
- [x] 1.2 `ScrapedArticle` に `score` を追加し、値を読み取る関数を作る。テストで、0以上の整数だけを受け付け、それ以外（欠落、負数、小数、文字列）は「なし」になることを確認する
- [x] 1.3 Zenn、Qiita、Hacker News、GitHub Trending と、AI・API連携の Zenn・Qiita で `score` を入れる。各スクレイパーのテストで、値が入ることと、値がなくても記事が返ることを確認する（GitHub は「1,564 stars today」と表記なし）
- [x] 1.4 `lib/run-scrape.ts` で保存する。テストで、値と単位が組で更新されること、値がないときは更新に含めず既存の値が残ることを確認する

## 2. 表示

- [x] 2.1 `ArticleCard` に表示する。コンポーネントのテストで、4つの単位の表記、桁区切り、値なしと0で表示されないことを確認する

## 3. 統合確認

- [x] 3.1 `npm run lint`、`npm test`、`npx tsc --noEmit`、`node scripts/check-constraints.mjs`、`npx openspec validate --all --strict` が通ることを確認する
- [x] 3.2 使い捨ての DB と実際のフィードで取得し、情報源ごとに評価値が入った件数を数え、画面に表示されることを確認する。マイグレーション前の DB に保存した記事が残り、次の取得で値が入ることを確認する。`npm run test:e2e` が通ることを確認する
- [x] 3.3 本番から作った Neon ブランチにマイグレーションを適用し、既存の記事の件数が変わらないことと、一覧が表示されることを確認する

## Workflow follow-up

- 本番 DB にマイグレーションを適用してからマージする（人が実行する）
- マージ後に取得し、本番のカードに評価値が出ることを確認して、change を archive する
