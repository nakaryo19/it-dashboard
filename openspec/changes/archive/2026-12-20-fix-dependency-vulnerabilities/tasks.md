# Tasks

## 1. effect の更新

- [x] 1.1 `package.json` の `overrides` に `"effect": "3.22.1"` を加えて `npm install` し、`npm ls effect` が 3.22.1 になることを確かめる
- [x] 1.2 `npx prisma generate` と `npx prisma migrate status` が成功することを確かめる（接続先が本番であることを確認し、読み取りだけを行う）

## 2. 開発時の依存の更新

- [x] 2.1 `npm audit fix`（`--force` なし）を実行し、`npm audit` の前後の件数と、残ったパッケージ・理由を控える
- [x] 2.2 `npm run lint`、`npm test`、`npm run test:e2e`、`npm run build`、`npx openspec validate --all --strict` が通ることを確かめる

## Workflow follow-up

- 開発サーバー（`npm run dev`、ユーザーが起動中のもの）は止めず、必要なら再起動をお願いする
- PR の説明に、`npm audit` とアラートの前後の件数、残ったものと理由、`package-lock.json` の差分の大半が optional な依存であることを書く
- マージ後、Dependabot のアラートが減っていることを確かめ、本番の表示と取得に問題がないことを確かめる
