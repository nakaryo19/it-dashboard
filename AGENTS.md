<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# プロジェクト概要

**it-dashboard** は Zenn・Qiita・GitHub Trending・Hacker News の記事と、JPCERT/CC・IPA・CISA KEV の脆弱性情報、AI・API連携の技術情報を一元管理する情報収集ダッシュボード。ソースとジャンルの対応は `lib/genres.ts` で定義する（AI・API連携の `SourceType` は分野で、フィードは `lib/scrapers/ai-feeds.ts`）。

- 開発は **openspec による仕様駆動**で進める。実装前に `openspec/changes/<change>/` の proposal・design・tasks・specs を確認すること。仕様判断に迷ったら該当 change のドキュメントを正本とする。
- 実装完了した change は `openspec/changes/archive/` に移動し、`openspec/specs/` を更新する。

## 開発フェーズ

AI 層は3段階で計画している。**フェーズを先取りしないこと。**

1. **Phase A（完了・ローカル専用）**: セマンティック検索。埋め込み生成 + pgvector 検索 + Python サービス。生成 AI（LLM）呼び出しは含めない。AWS への公開は 2026-12-08 に見送った。
2. **Phase B（保留）**: 出典付き RAG チャット、およびコストログ・上限ガードレール。LLM の利用料が発生するため着手しない。
3. **Phase C（一部実施）**: 記事取得の自動化は、無料の Vercel Cron（1日1回）で 2026-12-16 に実施した。日次 AI ダイジェストは LLM の利用料が発生するため保留。

## 制約（重要）

- **課金が発生するクラウドリソースやサービスを追加しない。** 少額でも不可。AWS は使わない。
- **セマンティック検索はローカル専用。** 本番（Vercel）に `AI_SERVICE_URL` / `AI_SERVICE_API_KEY` を設定しない。未設定の環境では検索 UI を表示しない。
- **OpenAI の使用量上限を設定した状態で開発する。** ローカルの検索と埋め込み生成は OpenAI を呼ぶ。
- **記事本文の全文スクレイピングを行わない。** 本文取得は Qiita API v2 の `body` など、規約上許容される範囲に限定する。Zenn は RSS の要約まで。
- 将来 AWS を再検討する場合も、NAT Gateway・API Gateway・常駐サービス・Lambda の VPC 配置は使わず、ログ保持期間は7日にする（`scripts/check-constraints.mjs` で検査）。

## アーキテクチャ

```
本番:     [Vercel] Next.js 16 (App Router) ── Prisma ──> [Neon PostgreSQL + pgvector]

ローカル: Next.js ──> FastAPI (ai-service / Python 3.12) ── psycopg ──> Neon
```

- AI 処理（埋め込み生成・ベクトル検索）は `ai-service/`（Python / FastAPI）に分離する。既存の TypeScript コードベースに AI ロジックを混ぜない。
- **AI サービスの API キーをクライアントに露出させない。** ai-service はサーバー側（Server Component / API Route）からのみ呼ぶ。

## Prisma と pgvector

**Prisma は `vector` 型をネイティブサポートしていない。**

- `schema.prisma` では `Unsupported("vector(1536)")` として宣言する
- 埋め込みの読み書き・類似度検索は `$queryRaw` / `$executeRaw`、または Python サービス側の psycopg で行う
- `CREATE EXTENSION IF NOT EXISTS vector;` はマイグレーション SQL に手動で追記する
- 埋め込みモデルを変更する際は再埋め込みが必要なため、`embeddingModel` カラムに使用モデル名を必ず記録する

## よく使うコマンド

```bash
npm run dev            # 開発サーバー起動
npm run build          # 本番ビルド（prisma generate を含む）
npm run lint           # ESLint
npm test               # Jest（ユニットテスト）
npm run test:coverage  # カバレッジ付きテスト
npm run test:e2e       # Playwright（E2E）
```

## ハーネス（自動検査）

- `openspec` は devDependency で版を固定している。ターミナルからは `npx openspec ...` で実行する。
- `.claude/settings.json` で権限と hook を定義している。編集後は ESLint と制約チェック、作業終了時は変更範囲の型チェック・テストが走る。
- 機械的に判定できる制約は `scripts/check-constraints.mjs` に追加し、`__tests__/harness/` にテストを書く。検査を緩めて通すのではなく、違反側を直すこと。
- CI（`.github/workflows/ci.yml`）で同じ検査を実行する。

## コーディング規約

- コミット前に `npm run lint` と `npm test` を通すこと。
- ユニットテストは Jest + ts-jest、E2E は Playwright。テストは `__tests__/` および `e2e/` に配置する。
- コンポーネントのテストは `__tests__/components/*.test.tsx` に置き、ファイル先頭に `@jest-environment jsdom` を書く（testing-library を使う）。
- Python サービスのテストは pytest。OpenAI API 呼び出しはモックすること（実 API をテストから叩かない）。
- `ai-service/` の依存は最小限に保ち、重量級ライブラリ（pandas 等）を追加しない。

## 作業の止め方

- 同じ修正方針で2回失敗したら、3回目を同じ方針で試さない。作業を止め、前提を見直して調査に戻るか、人間に確認する。
- 判断に迷うとき（仕様の解釈、課金が発生しうる構成、元に戻せない操作）は、作業を止めて人間に確認する。
- 完了は「検証した」ことで定義する。テストが通っただけでなく、期待結果が仕様に基づくことを確認する。

## ガイドブックとの対応

デジタル庁「AI駆動開発実践ガイドブック」(DS-930) のうち、本アプリで採用した項目と見送った項目は `docs/guidebook-mapping.md` にある。AI の利用箇所・利用ツール・入力してはならない情報は `docs/ai-usage.md`。PR を出すときは `.github/pull_request_template.md` のレビュー観点を確認する。
