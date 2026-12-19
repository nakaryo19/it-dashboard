# Design

## Context

- `npm ls effect`: `prisma@7.10.1 → @prisma/config@7.10.1 → effect@3.20.0`。`@prisma/config` は `effect` を `3.20.0` 固定で依存している
- アラートの内訳: ランタイム 1件（`effect`）、開発時 20件（`@babel/core`、`@humanfs/node`、`brace-expansion`、`browserslist`、`glob`、`js-yaml`、`minimatch`）
- `npm audit fix --dry-run` は、`package-lock.json` に他の OS 向けの optional な依存を多数追加する。修正後も `typescript-eslint` 系などが残る見込み
- 既存の `overrides` に `cross-spawn: ^7.1.2` がある

## Goals / Non-Goals

**Goals:**

- ランタイム依存のアラート（`effect`）を解消する
- 破壊的でない更新だけで解消できる開発時のアラートを閉じる
- 更新の前後で、`npm audit` とアラートの件数を比べられるようにする

**Non-Goals:**

- すべてのアラートを 0 件にすること。解消に破壊的更新が要るものは残してよい

## Decisions

- **`effect` は `overrides` で 3.22.1 に上げる。** Prisma 側に修正版がなく、`@prisma/config` が固定しているため、他に手段がない。同じ 3.x のパッチ更新で、`effect` を使うのは `prisma` CLI の設定読み込みだけなので影響が小さい。`prisma generate` と `prisma migrate status` で動作を確かめる。
- **`npm audit fix` を使い、`--force` は使わない。** `--force` は `eslint-config-next` などのメジャー更新を含み、検査（lint）を壊すおそれがある。破壊的でない更新だけを入れ、残りは件数と理由を記録する。
- **まとめて1つの PR にする。** どちらも `package-lock.json` を変える依存の更新で、検証（lint・Jest・E2E・build・Prisma）が同じ。

## Risks / Trade-offs

- [`effect` を上げて `prisma` CLI が動かなくなる] → `prisma generate`・`prisma migrate status`・`npm run build` で確かめ、動かなければ `overrides` を外して理由を記録する
- [`npm audit fix` で、Jest や ESLint の挙動が変わる] → lint・Jest・E2E・build を通す。通らない更新は入れない
- [`package-lock.json` の差分が大きく、レビューしにくい] → 差分の大半が optional な依存の追加であることを PR に書く
- [一部のアラートが残る] → 残った件数・パッケージ・直せない理由を PR に書く

## Migration Plan

1. 更新して、検証が通ることを確かめる
2. PR をマージすると、本番のデプロイで反映される
3. マージ後、Dependabot のアラートが減っていることを確かめる（反映に時間がかかる場合がある）
4. 戻すときは、コミットを revert して再デプロイする
