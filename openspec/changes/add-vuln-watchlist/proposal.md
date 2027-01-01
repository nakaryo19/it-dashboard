# Proposal

## Why

2026年12月の PHP の脆弱性は、JPCERT/CC では CyberNewsFlash で公開されたが、取得対象が注意喚起だけのため取り込まれなかった。また、CISA KEV の直近30日分は大半が使っていない製品で（確認時点で72件中、関係するものは Next.js の1件）、自分の技術スタックに関わる情報が埋もれる（issue #51）。

## What Changes

- 技術スタックのウォッチリストを定義し、該当する脆弱性の記事に対象の名前を表示する
- 脆弱性ジャンルでは、公開から7日以内の該当記事を一覧の先頭に出す
- CISA KEV は、ウォッチリスト該当とランサムウェア悪用だけを通常表示にする。残りは切り替えで表示する。既読・お気に入りは常に表示し、記事は削除しない
- JPCERT/CC の CyberNewsFlash も取得する。取得元を `jpcert.rdf` から `jpcert-all.rdf` に変える（`jpcert.rdf` には CyberNewsFlash が含まれない）

後続に回すもの: GitHub Advisory Database、MyJVN API、endoflife.date。

## Capabilities

### New Capabilities

- `vuln-watchlist`: ウォッチリストの該当判定、上位表示、CISA KEV の絞り込み

### Modified Capabilities

- `article-fetch`: JPCERT/CC の取得対象に CyberNewsFlash を加える
- `article-list`: 並び順に、脆弱性ジャンルの先頭固定という例外を加える

## Impact

- DB: `Article` に列 `watchTerms` を追加する（追加のみ）
- コード: ウォッチリストの定義、JPCERT の取得、`lib/run-scrape.ts`、`lib/articles.ts`、一覧のページと API、フィルターバー、記事カード
- 運用: デプロイの前に本番 DB へマイグレーションを適用する
- 依存・費用: 追加なし
- 前提: change `revise-article-freshness-order`（#45）を先に archive する
