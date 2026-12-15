# Proposal

## Why

AI と API 連携（AI Gateway、API 管理、MCP、LLM API、AI 駆動開発ツール）の技術情報は、一般の記事に混ざって埋もれやすい。専用のジャンルにまとめて、分野ごとに追えるようにする。

## What Changes

- 「AI・API連携」ジャンルを追加する。分野は「AI Gateway・API」「MCP・LLM」「開発ツール」。
- 情報源: Zenn の11トピック、公式ブログ・リリース情報の5フィード、Qiita の `MCP`・`Kong`・`APIGateway`・`MuleSoft` タグ。
- 記事の多い Zenn トピックと Qiita の `MCP` タグは、いいね・ストックが3以上の記事に絞る。
- 取得は既存の「記事を取得」ボタン（手動）で行う。
- すでに「一般」に保存された記事が対象のフィードに現れたら、このジャンルへ移す。
- フィード単位で失敗を扱い、1つの失敗で他の取得を止めない。
- `SourceType` に分野の値を3つ追加する（DB マイグレーションが必要）。

## Capabilities

### New Capabilities
<!-- なし -->

### Modified Capabilities
- `article-genre`: 3つ目のジャンルと分野の絞り込みを追加する。
- `article-fetch`: 技術情報フィードの取得と、一般記事の移動を追加する。
- `scraper-tests`: フィードのスクレイパーのテストを要求する。

## Impact

- コード: `lib/scrapers/`、`lib/genres.ts`、`lib/articles.ts`、`app/api/scrape/route.ts`、`app/_components/ArticleCard.tsx`・`FilterBar.tsx`
- DB: `SourceType` への値追加。記事が増える（1回目の取得で最大数百件）。
- 費用: 追加の課金なし。LLM 呼び出し、翻訳、要約はしない。
- 範囲外: 自動取得、ページ分割、Qiita の `ClaudeCode`・`LLM` タグ、公式ブログの本文や概要の保存。
