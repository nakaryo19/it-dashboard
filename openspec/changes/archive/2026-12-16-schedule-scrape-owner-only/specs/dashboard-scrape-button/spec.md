## REMOVED Requirements

### Requirement: 記事取得ボタンがスクレイピングAPIを呼び出す
**Reason**: 取得を1日1回の定期実行に移し、画面の「記事を取得」ボタンと `POST /api/scrape` を廃止する。
**Migration**: 取得の結果は、画面の「最終取得」の表示で確認する。
