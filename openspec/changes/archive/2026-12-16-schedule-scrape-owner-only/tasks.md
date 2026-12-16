# Tasks

## 1. 取得の定期実行

- [x] 1.1 `ScrapeRun` をスキーマに追加し、マイグレーション SQL を作成する（適用は確認後）
- [x] 1.2 取得処理（取得、upsert、一般からの移動、`ScrapeRun` の記録）を `lib/` に切り出す
- [x] 1.3 GET `/api/cron/scrape` を追加する（`CRON_SECRET` の検証を含む。テストを含む）
- [x] 1.4 `POST /api/scrape`、`ScrapeButton`、それらのテストと E2E を削除し、`vercel.json` にスケジュールを追加する

## 2. 所有者の識別

- [x] 2.1 Next.js 16 の `proxy` のドキュメントを読み、`proxy.ts` で `?key=` の検証と Cookie の設定を実装する（テストを含む）
- [x] 2.2 所有者の判定関数を追加し、`PATCH` の2つの API を所有者だけに限る（テストを含む）
- [x] 2.3 閲覧者の画面を、状態の表示だけにする（`readOnly`。コンポーネントテストを含む）

## 3. 表示

- [x] 3.1 ヘッダーに「最終取得」と失敗したソース名を表示する（テストを含む）

## 4. 仕上げ

- [x] 4.1 README（手動実行の方法、環境変数）と `AGENTS.md`（Phase C から取得の自動化を切り出す）を更新し、archive 時に spec の Purpose を更新する
- [x] 4.2 lint・tsc・Jest・E2E・build・`openspec validate --all --strict` を通す
- [x] 4.3 ローカルで `OWNER_KEY` と `CRON_SECRET` を設定して、閲覧者と所有者の画面、窓口の拒否と実行を確認する
- [x] 4.4 確認を取ったうえで、本番へ `prisma migrate deploy` を適用する（マージ前）
- [x] 4.5 Vercel の本番に `CRON_SECRET` と `OWNER_KEY` を設定してもらう（マージ前）
- [ ] 4.6 デプロイ後、所有者の端末でキーつき URL を開き、窓口を1回実行して、本番の表示を確認する
