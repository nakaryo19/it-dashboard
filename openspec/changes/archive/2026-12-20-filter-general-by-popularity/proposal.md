# Proposal

## Why

「一般」ジャンルの Qiita と Zenn は、評価を見ずに新着をそのまま保存している。Qiita は API の最新20件、Zenn は RSS の新着で、取得できるのは投稿から数十分の記事ばかりのため、いいね・ストックが付く前の記事が大量に混ざる（2026-12-20 の実測で、Qiita の最新20件はいいね・ストックとも全件 0）。記事の質を保つため、サイトのトップに出ている「注目記事」の要領で、評価のある記事だけを取得する。

## What Changes

- **Qiita（一般）**: 次の2つを併用し、URL で重複を除く
  - 公式の「人気の記事」フィード（`qiita.com/popular-items/feed`、30件）。URL の計測用パラメーター（`utm_…`）は取り除いて保存する
  - API v2 の検索で、直近7日に投稿されストックが3以上の記事（実測で1週間に約88件）
- **Zenn（一般）**: RSS をやめ、トレンド順の API（トップの「トレンド」と同じ並び）から、いいね3以上の記事を保存する
- 保存済みの Qiita・Zenn（一般）の記事のうち、**既読・お気に入りでないものを本番 DB から削除して取り直す**（実測: Zenn 163件、Qiita 362件。既読・お気に入りの 9件と 16件は残す）。削除は、デプロイ後に件数を示して改めて確認してから行う
- README の情報源の説明を更新する

対象外: AI・API連携の取得（変更しない）、GitHub Trending・Hacker News（取得元自体が人気順）、脆弱性ジャンル、評価の数値の DB への保存、画面の変更。

## Capabilities

### New Capabilities

なし。

### Modified Capabilities

- `article-fetch`: 「各ソースから記事メタデータを取得できる」の Zenn・Qiita の取得方法を変更し、「一般の Zenn・Qiita は評価のある記事に絞る」を追加する

## Impact

- `lib/scrapers/zenn.ts`、`lib/scrapers/qiita.ts`、`lib/scrapers/ai-feeds.ts`（Zenn のランキング取得の共通化）、`lib/scrapers/index.ts`、関連テスト、`README.md`
- 本番 DB: 既読・お気に入りでない Zenn・Qiita（一般）の記事を一度だけ削除する（約525件）。スキーマの変更はない
- Zenn の API は非公式のため、形が変わったら取得の失敗として画面に表示される（AI・API連携と同じ扱い）
- Zenn の API はトピックを返さないため、Zenn（一般）の記事のタグは付かなくなる（RSS では付いていた）
- 料金・環境変数・依存の追加はない
