# Proposal

## Why

`article-fetch` の spec は GitHub Trending から「リポジトリ名・説明・URL・言語」を取得すると定めているが、実装（`lib/scrapers/github-trending.ts`）は説明を取得しておらず、一覧にも表示されていない。GitHub Trending のカードはリポジトリ名とタグだけで何のリポジトリか分からず、セマンティック検索の埋め込み入力にも使える文章がない。spec と実装の乖離を解消する。

## What Changes

- GitHub Trending スクレイパーが、各リポジトリの説明文を取得して `bodyText` に格納する（説明文のない repo は `undefined`）。
- HTML タグの除去・HTML エンティティのデコード・空白の正規化を行ってから格納する。
- 記事カードに、GitHub Trending 記事の説明文を表示する（最大2行で切り詰め）。
- Qiita の `bodyText` は全文のため、カードには表示しない（説明文の表示は GitHub Trending のみ）。
- スキーマ変更・マイグレーションは行わない（既存の `bodyText` 列を使う）。

## Capabilities

### New Capabilities
<!-- なし -->

### Modified Capabilities
- `article-fetch`: GitHub Trending の説明文を取得し `bodyText` に保存することを明示する。
- `article-list`: GitHub Trending 記事に説明文を表示する。

## Impact

- コード: `lib/scrapers/github-trending.ts`、`app/_components/ArticleCard.tsx`
- テスト: `__tests__/scrapers/github-trending.test.ts`、ArticleCard の表示テスト、必要なら E2E
- DB: 変更なし。`bodyText` が埋まることで、再取得後は ai-service の埋め込み対象に説明文が含まれる（ローカルのみ・OpenAI 利用量はごく少量）。
- 範囲外: リポジトリの README 取得（全文スクレイピングに当たるため行わない）、Zenn・HN への説明表示、`?source=zenn` の spec 表記ずれ。
