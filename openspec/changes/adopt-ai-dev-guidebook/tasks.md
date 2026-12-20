# Tasks

## 1. 制約チェックの追加（テストファースト）

- [x] 1.1 `__tests__/harness/` に、アクションの SHA 固定・AGENTS.md 200 行未満・CLAUDE.md が `@AGENTS.md` のみ・PR テンプレートの 9 観点・deny の認証情報パターン・監査ログの gitignore を検査するテストを先に書き、`npm test` で失敗することを確認する
- [x] 1.2 `scripts/check-constraints.mjs` に上記の検査を実装し、`npm test` と `node scripts/check-constraints.mjs` が通る（この時点では 2〜5 の対象が未整備のため、検査は各グループ完了時に有効化する）

## 2. CI のセキュリティ検査

- [x] 2.1 `.github/workflows/ci.yml` の全アクションを `gh api` で解決したコミット SHA に固定し、`permissions` をジョブごとに最小化する。`node scripts/check-constraints.mjs` が SHA 固定を検査して通る
- [x] 2.2 `npm audit --audit-level=high` と gitleaks（SHA256 検証付き取得）のステップを追加し、ローカルで同等のコマンドを実行して成功することを確認する
- [x] 2.3 カバレッジ計測（`npm run test:coverage`）と SBOM（CycloneDX）生成をアーティファクト保存付きで追加し、ローカルで `bom.json` が生成されることを確認する
- [x] 2.4 `.github/workflows/codeql.yml` を追加する（JavaScript/TypeScript と Python、PR・main・週次）。YAML を `npx --yes @action-validator/cli` 等で検証するか、PR の Actions で成功することを確認する
- [ ] 2.5 `.github/dependabot.yml` を追加する（npm・pip・github-actions、週次）。PR 作成後に Dependabot の設定エラーが出ないことを確認する

## 3. AI エージェントの権限と監査ログ

- [x] 3.1 `.claude/settings.json` の deny に `~/.ssh`・`~/.aws`・`~/.config/gh`・`~/.npmrc` の Read を追加し、制約チェックのテストが通る
- [x] 3.2 `.claude/hooks/audit-bash.sh` を追加し、PostToolUse（Bash）に登録する。サンプル入力をパイプして `.claude/logs/ai-commands.log` に 1 行追記されることを確認する
- [x] 3.3 `.gitignore` に `.claude/logs/` を追加し、`git status` に現れないことを確認する

## 4. レビュー観点と記録

- [x] 4.1 `.github/pull_request_template.md` を追加する（概要・関連 change・AI 利用の有無・2.3.7 の 9 観点・テスト）。制約チェックが 9 観点を検出して通る
- [x] 4.2 `docs/ai-usage.md` を作る（AI 利用箇所、利用ツール・モデル、入力してはならない情報、ログの扱い）。先頭に目的を 1〜2 文書く
- [x] 4.3 `docs/guidebook-mapping.md` を作る（DS-930 の項目 → 採用・一部採用・見送り・対象外 と理由、対応する spec・設定ファイル）。design.md の表を元に、導入後の状態を反映する
- [x] 4.4 `docs/adr/0001-adopt-ds930-subset.md` を作り、採用方針（無料・機械で強制できるものを優先）を記録する
- [x] 4.5 AGENTS.md に「ガイドブックとの対応」の節を追加し `docs/` へリンクする。行数が 200 未満で制約チェックが通る

## 5. ブランチ保護と最終確認

- [x] 5.1 **ユーザーの承認を得てから** `gh api` で main のブランチ保護（PR 必須・必須チェック: CI の各ジョブ）を設定し、直接 push が拒否されることを確認する。承認が得られない場合は手順を `docs/` に記すだけにする
- [x] 5.2 `npm run lint`・`npm test`・`node scripts/check-constraints.mjs`・`npx openspec validate --all --strict` が通り、PR の CI が全て成功することを確認する
- [x] 5.3 Zenn 記事の下書きを `article/` に作る（Git 管理外。調べた内容、判断、詰まった点、見送り理由を design.md と docs から構成する）

## 6. 追加対応（ガイドブック再読後に判明した差）

- [x] 6.1 制約チェックのテストを先に書き（4 件失敗を確認）、サンドボックス有効・`denyRead`・`disableBypassPermissionsMode`・AGENTS.md の停止ルールの検査を実装して通す
- [x] 6.2 `.claude/settings.json` に `sandbox`（enabled・denyRead）と `disableBypassPermissionsMode` を追加し、AGENTS.md に「作業の止め方」を追加する。`npm test`・`git ls-remote`・`prisma generate` が通ることを確認する
- [x] 6.3 サンドボックス内で `gh` が使えない問題に対処する。`sandbox.excludedCommands` は効かないことを新しいセッションで確認したため設定しない。`gh` は `dangerouslyDisableSandbox` で個別に実行し、deny は維持する。`gh api user` がサンドボックス外で成功することを確認する

## Workflow follow-up

- PR のマージ後に change をアーカイブし、`openspec/specs/dev-governance/` が作られたことを確認する。
