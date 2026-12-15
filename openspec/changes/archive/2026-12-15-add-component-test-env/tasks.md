# Tasks

## 1. 環境

- [x] 1.1 `jest-environment-jsdom`（30 系）・`@testing-library/react`・`@testing-library/dom`・`@testing-library/user-event` を devDependency に追加する
- [x] 1.2 `jest.config.ts` の `testMatch` に `*.test.tsx` を追加する

## 2. テスト

- [x] 2.1 `ArticleCard.test.ts` を testing-library の `.test.tsx` に置き換える（今のケースを保つ）
- [x] 2.2 `ArticleList` の既読・お気に入り切替の成功と失敗のテストを追加する
- [x] 2.3 `FilterBar` のジャンル切替とソース選択肢のテストを追加する

## 3. 検証

- [x] 3.1 lint・tsc・Jest・build・`openspec validate --all --strict` を通す
- [x] 3.2 追加した操作テストが、対象の処理を一時的に壊すと失敗することを確認する
