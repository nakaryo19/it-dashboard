# IT情報収集ダッシュボード

Zenn・Qiita・GitHub Trending・Hacker News の最新記事と、脆弱性情報、AI・API連携の技術情報を一元管理するダッシュボードです。手動スクレイピング実行・既読管理・お気に入り機能を備えています。

**デプロイ済みアプリ: https://it-dashboard-six.vercel.app/**

## 機能

- **記事取得** — ボタン1つで全ソースから最新記事を取得（手動実行）
- **ジャンル切替** — 「一般」「脆弱性」「AI・API連携」を切り替えて表示
- **記事一覧** — ソース・既読/未読/お気に入りでフィルタリング。50件ずつのページ送り
- **既読管理** — 記事タイトルクリックで自動既読、ボタンでトグル
- **お気に入り** — 気になる記事を★でブックマーク
- **セマンティック検索（ローカル専用）** — 自然文で記事を検索。公開版では検索欄を表示しません

## アーキテクチャ

```
本番:     [Vercel] Next.js ── Prisma ──> [Neon PostgreSQL + pgvector]

ローカル: Next.js ──> FastAPI (ai-service) ── psycopg ──> Neon
                          └──> OpenAI Embeddings API
```

検索は AWS Lambda での公開を計画していましたが、課金が発生しないことを優先して見送りました。

## 技術スタック

| カテゴリ | 技術 |
|---|---|
| フレームワーク | Next.js 16 (App Router) |
| データベース | Neon PostgreSQL |
| ORM | Prisma 7 |
| スタイリング | Tailwind CSS 4 |
| AI サービス | Python 3.12 / FastAPI / OpenAI Embeddings（ローカル専用） |
| テスト | Jest + ts-jest / Playwright / pytest |
| デプロイ | Vercel |

## 対応ソース

| ソース | 取得方法 |
|---|---|
| Zenn | RSS フィード |
| Qiita | API v2 |
| GitHub Trending | HTML スクレイピング |
| Hacker News | Firebase REST API |
| JPCERT/CC（脆弱性） | RSS の注意喚起 |
| IPA（脆弱性） | 重要なセキュリティ情報の RSS |
| CISA KEV（脆弱性） | JSON フィード（直近30日に追加されたもの） |
| AI Gateway・API（AI・API連携） | Zenn のトピック、Kong・MuleSoft の公式ブログ、Qiita のタグ |
| MCP・LLM（AI・API連携） | Zenn のトピック、MCP の公式ブログ、Qiita のタグ |
| 開発ツール（AI・API連携） | Zenn のトピック、GitHub Changelog（Copilot）、Claude Code のリリース |

## セットアップ

### 1. 依存関係のインストール

```bash
npm install
```

### 2. 環境変数の設定

`.env` ファイルの `DATABASE_URL` に Neon PostgreSQL の接続文字列を設定します。

```bash
# .env
DATABASE_URL="postgresql://<user>:<password>@<host>/<dbname>?sslmode=require"
```

[Neon](https://neon.tech) でデータベースを作成し、接続文字列を取得してください。

### 3. データベースのマイグレーション

```bash
npx prisma migrate dev --name init
```

### 4. 開発サーバーの起動

```bash
npm run dev
```

[http://localhost:3000](http://localhost:3000) にアクセスしてください。

## セマンティック検索を使う（任意・ローカル）

OpenAI の API 利用料が発生します。先に OpenAI 側で使用量の上限を設定してください。

1. `.env` に `OPENAI_API_KEY`、`AI_SERVICE_API_KEY`（任意の文字列）、`AI_SERVICE_URL=http://localhost:8000` を追加する
2. 別のターミナルで ai-service を起動する

   ```bash
   cd ai-service
   uv sync
   uv run python scripts/embed_cli.py          # 未埋め込みの記事を処理
   uv run uvicorn app.main:app --port 8000
   ```

3. `npm run dev` を起動し直すと検索欄が表示される

詳細は [ai-service/README.md](ai-service/README.md) を参照してください。

## スクリプト

```bash
npm run dev          # 開発サーバー起動
npm run build        # 本番ビルド（prisma generate を含む）
npm run start        # 本番サーバー起動
npm test             # テスト実行
npm run test:coverage  # カバレッジ付きテスト実行
npm run test:e2e     # E2E テスト実行
```

## デプロイ（Vercel）

1. Vercel プロジェクトの環境変数に `DATABASE_URL` を設定
2. GitHub リポジトリを Vercel に連携してデプロイ

`AI_SERVICE_URL` と `AI_SERVICE_API_KEY` は設定しません（検索欄が非表示になります）。

本番環境では `npm run build`（`prisma generate && next build`）が自動実行されます。

デプロイ先: https://it-dashboard-six.vercel.app/

## プロジェクト構成

```
├── app/
│   ├── _components/     # UI コンポーネント
│   ├── api/             # API Routes
│   └── page.tsx         # メインページ（Server Component）
├── ai-service/          # 埋め込み生成・ベクトル検索（Python）
├── openspec/            # 仕様
├── lib/
│   ├── prisma.ts        # Prisma クライアント
│   └── scrapers/        # 各ソースのスクレイパー
├── prisma/
│   ├── schema.prisma    # データモデル
│   └── migrations/      # マイグレーションファイル
└── __tests__/           # ユニットテスト
    ├── api/
    └── scrapers/
```
