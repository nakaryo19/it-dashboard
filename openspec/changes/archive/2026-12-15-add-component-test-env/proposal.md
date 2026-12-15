# Proposal

## Why

コンポーネントのテストは `renderToStaticMarkup` で代用しており、表示の有無しか確認できない。クリックによる楽観的更新や取り消し、ジャンル切替の URL 更新は E2E に頼っているが、既読切替の E2E は未読記事がないとスキップされる（#15）。

## What Changes

- Jest で、ファイルごとに jsdom 環境を使えるようにする（既存のテストは node 環境のまま）。
- `@testing-library/react`・`@testing-library/dom`・`@testing-library/user-event`・`jest-environment-jsdom` を devDependency に追加する。
- `ArticleCard` のテストを testing-library に置き換え、`ArticleList` と `FilterBar` の操作テストを追加する。
- アプリのコード、E2E、CI の定義は変えない。

## Capabilities

### New Capabilities
- `component-tests`: DB やサーバーなしで、コンポーネントの表示と操作を検証できる状態を保つ。

### Modified Capabilities
<!-- なし -->

## Impact

`jest.config.ts`、`package.json`・`package-lock.json`、`__tests__/components/`。本番のバンドルには影響しない。追加するパッケージは MIT ライセンスで無料。
