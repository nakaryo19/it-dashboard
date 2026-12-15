# Tasks

## 1. 取得

- [x] 1.1 `lib/articles.ts` にページ単位の取得（件数、ページ番号の丸め、`skip`・`take`、並び順）を追加する（テストを含む）

## 2. 表示

- [x] 2.1 ページ送りの部品を追加し、`app/page.tsx` で使う（検索の表示中は出さない。テストを含む）
- [x] 2.2 `FilterBar` と `SearchBox` の操作で `page` を消す（テストを含む）
- [x] 2.3 E2E に、次のページへの移動と、絞り込みで1ページ目に戻る確認を追加する

## 3. 仕上げ

- [x] 3.1 README の機能の説明を更新する
- [x] 3.2 lint・tsc・Jest・E2E・build・`openspec validate --all --strict` を通す
- [x] 3.3 画面で確認し、ページのサイズと応答時間を変更前と比べる
