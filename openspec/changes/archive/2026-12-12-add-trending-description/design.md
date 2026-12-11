## Context

GitHub Trending のスクレイパーは `<article class="Box-row">` を正規表現で切り出し、リポジトリ名と言語だけを取っている。説明文は同じブロック内の `<p class="col-9 color-fg-muted ...">` にある。`ScrapedArticle.bodyText` と `/api/scrape` の upsert は Qiita 向けに既に対応済みで、`bodyText` が `undefined` のとき update では既存値を保持する。

## Goals / Non-Goals

**Goals:**
- 説明文を取得して `bodyText` に保存し、カードに表示する。
- スキーマ・API・ai-service を変更しない。

**Non-Goals:**
- README など全文の取得（規約上の制約）。
- Zenn・HN への説明表示。

## Decisions

- **保存先は既存の `bodyText`**: 専用カラムを増やさない。マイグレーション不要で、ai-service が `bodyText` を埋め込み入力に使うので検索品質にも寄与する。代案の `description` カラム追加は、Neon へのマイグレーションが要るため見送る。
- **取得方法**: ブロック内の `<p ...>...</p>` のうち最初のものを取り、タグ除去 → エンティティのデコード（`&amp; &lt; &gt; &quot; &#39;` と数値参照）→ 空白の正規化（連続空白を1つに、trim）。空文字なら `undefined`。クラス名は変わりうるため `col-9` に依存せず、`<h2>` 以降で最初に現れる `<p>` を使う。HTML 構造が変わって取れない場合は `undefined` となり、記事保存は継続する。
- **表示は GitHub Trending のみ**: `ArticleCard` で `sourceType === "GITHUB_TRENDING" && bodyText` のとき `line-clamp-2` で表示する。Qiita の `bodyText` は全文のため出さない。条件をソース種別で縛ることで、将来他ソースの `bodyText` が増えても意図せず表示されない。
- **エスケープ**: React の通常のテキスト描画を使い、`dangerouslySetInnerHTML` は使わない。

## Risks / Trade-offs

- [GitHub の HTML 変更で説明が取れなくなる] → 取得失敗は `undefined` で握りつぶし、既存のテストで構造を固定する。実機の HTML との差は apply 時に手動の取得で確認する。
- [既存レコードは再取得するまで説明がない] → 次回のスクレイプで upsert により埋まる。バックフィルは不要。
- [再取得で `bodyText` が変わると埋め込みが古くなる] → 埋め込みの更新はローカルでの手動実行で、説明文は短く OpenAI の消費は軽微。
