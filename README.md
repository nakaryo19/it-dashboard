# IT情報収集ダッシュボード

Zenn・Qiita・GitHub Trending・Hacker News の最新記事と、脆弱性情報、AI・API連携の技術情報を一元管理するダッシュボードです。定期的な記事取得・既読管理・お気に入り機能を備えています。

**デプロイ済みアプリ: https://it-dashboard-six.vercel.app/**

## 機能

- **記事取得** — 1日1回の定期実行（Vercel Cron）で全ソースから最新記事を取得。画面に「最終取得」と失敗したソースを表示
- **ジャンル切替** — 「一般」「脆弱性」「AI・API連携」を切り替えて表示
- **記事一覧** — ソース・既読/未読/お気に入りでフィルタリング。50件ずつのページ送り
- **既読管理** — 記事タイトルクリックで自動既読、ボタンでトグル（所有者のみ）
- **お気に入り** — 気になる記事を★でブックマーク（所有者のみ）
- **閲覧は誰でも可** — 既読・お気に入りの変更は所有者に限定。所有者は `?key=<OWNER_KEY>` で1回アクセスすると Cookie（約1年）で識別される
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
| Zenn | トレンド順の API（非公式）から、いいね3以上の記事 |
| Qiita | 公式の「人気の記事」フィードと、API v2 の検索（直近7日でストック3以上）の併用 |
| GitHub Trending | HTML スクレイピング |
| Hacker News | Firebase REST API |
| JPCERT/CC（脆弱性） | RSS の注意喚起 |
| IPA（脆弱性） | 重要なセキュリティ情報の RSS |
| CISA KEV（脆弱性） | JSON フィード（直近30日に追加されたもの） |
| AI Gateway・API（AI・API連携） | Zenn のトピック、Kong・MuleSoft の公式ブログ、Qiita のタグ |
| MCP・LLM（AI・API連携） | Zenn のトピック、MCP の公式ブログ、Qiita のタグ |
| 開発ツール（AI・API連携） | Zenn のトピック、GitHub Changelog（Copilot）、Claude Code のリリース |

一般の Zenn・Qiita は、新着をそのまま取らず、評価のある記事に絞ります（新着は評価が付く前の記事ばかりになるため）。そのため、記事が一覧に現れるのは、評価が付いた投稿の1〜3日後になります。Qiita の検索は「いいね」で絞れないので、ストックを使っています。Zenn の API は記事のトピックを返さないため、Zenn の記事にはタグが付きません。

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

1. Vercel プロジェクトの環境変数（Production）に次を設定
   - `DATABASE_URL`
   - `CRON_SECRET` — 定期実行の窓口の認証。`openssl rand -hex 32` で生成する。未設定だと取得は常に拒否される
   - `OWNER_KEY` — 所有者の識別。同様に生成する。未設定だと全員が閲覧者になる
2. GitHub リポジトリを Vercel に連携してデプロイ

`AI_SERVICE_URL` と `AI_SERVICE_API_KEY` は設定しません（検索欄が非表示になります）。

Functions の実行リージョンは、`vercel.json` の `regions` でシンガポール（`sin1`）にしています。Neon の DB がシンガポール（`ap-southeast-1`）にあり、1回の表示で DB に複数回問い合わせるためです。DB のリージョンを変える場合は、こちらも揃えてください。

### 記事取得（定期実行）

`vercel.json` で、毎日 21:00 UTC（日本時間の午前6時台）に `GET /api/cron/scrape` を実行します。朝8時からの閲覧に間に合うよう、この時刻にしています。Vercel の Cron は UTC でしか指定できません（日本は夏時間がないので、ずれません）。Hobby プランでは、実行は1日1回までで、時刻は指定した時間帯（6:00〜6:59）の中でずれます。

手動で実行するときは、同じ窓口を `CRON_SECRET` つきで呼びます。

```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://<デプロイ先>/api/cron/scrape
```

ローカルで試すときは、`CRON_SECRET` を設定して `npm run dev` を起動し、`http://localhost:3000/api/cron/scrape` を呼びます。ローカルの `DATABASE_URL` が本番を指している場合は、本番の DB に書き込まれます。

### 所有者として使う

新しい端末では、最初に `https://<デプロイ先>/?key=<OWNER_KEY>` を開きます。Cookie が設定され、以降は通常の URL で既読・お気に入りを切り替えられます。キーを変えると、全端末の所有者が無効になります。

本番環境では `npm run build`（`prisma generate && next build`）が自動実行されます。

デプロイ先: https://it-dashboard-six.vercel.app/

## 外部から記事を読む（API）

ダイジェストの生成など、外部から新着を読むための API です。認証は不要です。

```bash
# 指定した日時以降に集まった、一般ジャンルの未読を最大50件
curl "https://<デプロイ先>/api/articles?genre=general&status=unread&since=2027-01-01T06:00:00%2B09:00&limit=50"

# 直近の取得の日時と、失敗したソース
curl "https://<デプロイ先>/api/status"
```

| パラメータ | 内容 |
| --- | --- |
| `genre` | `general`・`vuln`・`ai`。省略すると全ジャンル |
| `source`・`status` | 画面の絞り込みと同じ（`status` は `unread`・`read`・`favorite`） |
| `since` | 最初に取得した日時がこれ以降の記事。タイムゾーンつきの ISO 8601 |
| `limit` | 最大件数。100を超える指定は100件になる。省略すると全件 |
| `kev` | `all` で、関係しない CISA KEV も含める |

前回読んだ `/api/status` の `lastScrapedAt` を次の `since` に使うと、その後に集まった記事だけを取得できます。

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
