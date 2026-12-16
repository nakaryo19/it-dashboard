# Tasks

## 1. リージョンの指定

- [x] 1.1 `vercel.json` に `"regions": ["sin1"]` を加え、JSON として読めること、`crons` が変わっていないことを確かめる
- [x] 1.2 `README.md` のデプロイの説明に、Neon と同じ `sin1` で動かすことと理由を書き、記述が `vercel.json` と一致することを確かめる

## 2. 確認

- [x] 2.1 `npm run lint`、`npm test`、`npm run build`、`npx openspec validate --all --strict` が通ることを確かめる

## Workflow follow-up

- PR のプレビューで測れる場合は、`x-vercel-id` が `sin1` であることをマージ前に確かめる（プレビューに認証がある場合はマージ後に確かめる）
- マージ後、本番で `x-vercel-id` が `sin1` であることを確かめ、design.md と同じ URL の TTFB を測って前後を報告する
- 翌朝の定期実行後、「最終取得」が更新され、新しい失敗ソースがないことを確かめる
