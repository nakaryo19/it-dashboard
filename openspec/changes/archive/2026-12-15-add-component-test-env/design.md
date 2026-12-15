# Design

## Context

Jest は `testEnvironment: node`、`testMatch` は `*.test.ts` のみで、ts-jest が `tsconfig.json`（`jsx: react-jsx`）を使って変換している。ローカルは Node 22.14、CI は Node 22。CI は `npm test` を実行するので、定義の変更は要らない。

## Goals / Non-Goals

**Goals:** 操作を伴うコンポーネントテストを、既存のテストに影響を与えずに書けるようにする。

**Non-Goals:** E2E の置き換えや修正、カバレッジ目標の設定、Server Component（`app/page.tsx`）のテスト。

## Decisions

- **環境はファイル先頭の `@jest-environment jsdom` で指定する。** 全体を jsdom にすると、API Route やスクレイパーのテストの実行環境が変わる。`projects` による分割は、この規模では設定が増えるだけになる。
- **`testMatch` に `*.test.tsx` を足す。** コンポーネントのテストは JSX で書く。
- **`@testing-library/jest-dom` は入れない。** 最新の 8 系は Vitest 向けで、Jest では旧系列の 6 系を使うことになる。標準の matcher と testing-library のクエリで足りる。
- **操作は `user-event`、通信は `fetch` のモック、画面遷移は `next/navigation` のモックで再現する。**
- **E2E との分担:** 状態の変化と分岐はコンポーネントテスト、実際の画面と URL の結合は E2E。

## Risks / Trade-offs

- [jsdom は実ブラウザではなく、CSS の見た目（`line-clamp` など）は検証できない] → 見た目は目視と E2E で確認する。
- [jsdom には `Response` などがない] → `fetch` のモックは、使う項目（`ok`・`json`）だけを持つオブジェクトを返す。
- [devDependency が増え、Dependabot の対象も増える] → 4つに絞る。
