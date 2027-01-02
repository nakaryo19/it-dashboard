# Proposal

## Why

Zenn のいいねや Hacker News のスコアなどの評価値は、絞り込みに使うか、読まずに捨てている。一覧を見ても、どの記事が注目されているか分からず、並び順の改善（issue #50）にも使えない（issue #46）。

## What Changes

- 取得のときに、記事の評価値と単位を保存する: Zenn のいいね、Qiita のストック、Hacker News のスコア、GitHub Trending の今日のスター増加数
- 記事カードに「いいね 42」「★ +1,564/日」のように小さく表示する
- 評価値が取れない記事も、今までどおり保存する。評価値は表示しない

並び順（#50）と `GET /api/articles` の項目は変えない。

## Capabilities

### New Capabilities

なし。

### Modified Capabilities

- `article-fetch`: 評価値の保存と、取れないときの扱いを追加する
- `article-list`: カードへの評価値の表示を追加する

## Impact

- DB: `Article` に NULL を許す列を2つと、単位の enum を追加する。本番 DB への手動の適用が**マージの前に**必要
- コード: `lib/scrapers/`（zenn、qiita、hacker-news、github-trending、ai-feeds、types）、`lib/run-scrape.ts`、`app/_components/ArticleCard.tsx` とテスト
- 通信の回数・依存・環境変数・費用: 変更なし
