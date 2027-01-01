# Spec Delta

## MODIFIED Requirements

### Requirement: 脆弱性情報を公開フィードから取得できる
システムは JPCERT/CC の RSS（新着情報全体）、IPA の重要なセキュリティ情報の RSS、CISA KEV の JSON から脆弱性情報を取得しなければならない（SHALL）。保存するのはフィードが提供する情報のみとし、リンク先の本文は取得してはならない（SHALL NOT）。

#### Scenario: JPCERT/CC の注意喚起
- **WHEN** JPCERT/CC の取得が実行される
- **THEN** 注意喚起（URL が `/at/` 配下）のタイトル・URL・日付が保存され、Weekly Report の項目は保存されない

#### Scenario: JPCERT/CC の CyberNewsFlash
- **WHEN** JPCERT/CC の取得が実行される
- **THEN** CyberNewsFlash（URL が `/newsflash/` 配下）のタイトル・URL・日付も保存される

#### Scenario: IPA の重要なセキュリティ情報
- **WHEN** IPA の取得が実行される
- **THEN** タイトル・URL・日付が保存され、同じ URL の項目は日付が最も新しい1件になる

#### Scenario: CISA KEV の直近分
- **WHEN** CISA KEV の取得が実行される
- **THEN** 追加日が直近30日以内の脆弱性が、CVE ID と名称をタイトル、NVD の詳細ページを URL、追加日を公開日、ベンダーと製品をタグ、概要を `bodyText` として保存される

#### Scenario: ランサムウェアでの悪用が確認されている
- **WHEN** KEV の項目の `knownRansomwareCampaignUse` が `Known` である
- **THEN** タグに「ランサムウェア悪用」が追加される
