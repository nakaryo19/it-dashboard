# Proposal

## Why

記事の取得にタイムアウトがなく、応答しない情報源が1つあるだけで取得全体が終わらない。また、Hacker News は記事1件の取得に失敗すると、残りの記事も保存されない（issue #48）。

## What Changes

- 情報源への全ての通信を、本文の受信も含めて10秒で打ち切る
- Hacker News は、取れた記事だけを保存する。全件が取れなかったときだけ失敗にする

失敗の記録（`ScrapeRun`）と画面の表示は、今の仕組みのまま使う。

## Capabilities

### New Capabilities

なし。

### Modified Capabilities

- `article-fetch`: 応答しない情報源の打ち切りと、Hacker News の部分的な失敗の扱いを追加する

## Impact

- コード: `lib/scrapers/` の通信部分、`lib/scrapers/hacker-news.ts` とテスト
- DB・画面・依存・環境変数・費用: 変更なし
- マージの順序: 取得の処理を変えるため、#51 を本番の定期実行で確認した後にマージする
