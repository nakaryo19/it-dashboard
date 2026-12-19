# Proposal

## Why

GitHub の Dependabot アラートが21件開いたままになっている（2026-12-20 時点）。内訳はランタイム依存の `effect`（high）1件と、開発時のみ使う依存（`brace-expansion`・`js-yaml`・`minimatch`・`browserslist` など）20件。`effect` は `prisma` 本体が `@prisma/config` 経由で 3.20.0 に固定しており、Prisma は 7.10.1 が最新（次は 8.0 の RC のみ）なので、Prisma の更新では解消しない。

## What Changes

- `package.json` の `overrides` に `effect: 3.22.1` を加える（既存の `cross-spawn` と同じ方法。パッチ更新）
- `npm audit fix`（破壊的でない更新だけ）で、開発時の依存を更新する。`--force` は使わない
- 解消しきれないアラートは無理に直さず、残った件数と理由を PR に書く

対象外: メジャー更新（`eslint-config-next`、typescript-eslint 周りなど）、Prisma 8 系への移行。

## Capabilities

### New Capabilities

なし。

### Modified Capabilities

なし。依存パッケージの更新だけで、機能の振る舞いは変わらない（`skip_specs: true`）。

## Impact

- `package.json`（`overrides`）と `package-lock.json`
- `package-lock.json` には、他の OS 向けの追加パッケージ（optional な依存）が多数入り、差分が大きくなる。動作には影響しない
- `effect` はアプリのコードから直接使っておらず、`prisma` CLI の設定読み込みだけが使う
- 料金・環境変数・DB の変更はない
