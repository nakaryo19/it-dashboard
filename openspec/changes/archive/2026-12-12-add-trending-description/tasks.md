## 1. スクレイパー

- [x] 1.1 `lib/scrapers/github-trending.ts` に説明文の抽出を追加する（`<h2>` 以降の最初の `<p>`、タグ除去・エンティティのデコード・空白の正規化、空なら `undefined`）
- [x] 1.2 抽出結果を `ScrapedArticle.bodyText` に設定する
- [x] 1.3 `__tests__/scrapers/github-trending.test.ts` に、説明あり・説明なし・タグやエンティティを含む説明・空白の正規化のケースを追加する

## 2. 表示

- [x] 2.1 `app/_components/ArticleCard.tsx` に、GitHub Trending かつ `bodyText` ありのとき説明文を `line-clamp-2` で表示する
- [x] 2.2 ArticleCard のテスト（またはE2E）に、GitHub Trending で表示される・Qiita や `bodyText` なしでは表示されないケースを追加する

## 3. 検証

- [x] 3.1 `/api/scrape` が `bodyText` を保存することを既存テストで確認する（変更不要の確認）
- [x] 3.2 `npm run lint`・`npx tsc --noEmit`・`npm test`・`npx openspec validate --all --strict` を通す
- [x] 3.3 ローカルで実際にスクレイプし、GitHub Trending の説明文が表示されることを目視確認する
