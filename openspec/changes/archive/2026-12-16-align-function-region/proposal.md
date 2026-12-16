# Proposal

## Why

ジャンル・ソース・ページの切り替えに、本番で約1.15秒かかっている（2026-12-16 測定、TTFB）。Vercel の実行リージョンが米国東部（`iad1`）、Neon がシンガポール（`ap-southeast-1`）にあり、1回の表示で順番に行う3〜4回の問い合わせが、毎回この距離を往復しているためと考えられる。

## What Changes

- `vercel.json` に `"regions": ["sin1"]` を加え、Vercel Functions の実行リージョンを Neon と同じシンガポールにする
- README のデプロイの説明に、リージョンとその理由を書く

対象外: 問い合わせの並列化、切り替え中の読み込み表示。この変更の効果を見てから、必要なら別の change にする。

## Capabilities

### New Capabilities

なし。

### Modified Capabilities

なし。デプロイ設定だけの変更で、機能の振る舞いは変わらない（`skip_specs: true`）。

## Impact

- `vercel.json`、`README.md`
- リージョンはプロジェクト全体に効くため、画面・API・定期実行（`/api/cron/scrape`）のすべてがシンガポールで動く
- アプリのコード、DB、環境変数、依存の変更はない。料金は発生しない（Hobby プランで、単一リージョンの指定は無料）
