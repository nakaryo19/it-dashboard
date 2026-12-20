# Proposal

## Why

2026-12-17 にデジタル庁が「AI駆動開発実践ガイドブック」(DS-930 v1.0) を公表した。本アプリは Claude Code で開発しており、hook・権限・CI・openspec による仕様駆動を既に備えているが、ガイドブックと照らすと SAST・シークレットスキャン・依存脆弱性スキャン・SBOM・AI 生成コードのレビュー観点・AI 利用の記録が未整備である。無料で導入できるものを取り入れ、取り入れないものは理由を残す。導入の過程は Zenn 記事にする。

## What Changes

- CI にセキュリティ検査を追加する: CodeQL（SAST）、gitleaks（シークレット）、`npm audit`（依存脆弱性）、カバレッジ計測、SBOM（CycloneDX）生成。Dependabot を有効にする。
- GitHub Actions の外部アクションをコミット SHA で固定し、ジョブの権限を最小にする（OWASP CICD-SEC-5/8）。
- `.claude/settings.json` で認証情報ファイルの読取りを拒否する範囲を広げ、AI が実行した Bash コマンドをローカルの監査ログに記録する hook を追加する。
- PR テンプレートに「AI 生成コードのレビュー必須項目」（ガイドブック 2.3.7）を載せる。
- `docs/` に、AI 利用箇所・利用ツール一覧、ガイドブックとの対応表（採用・見送りと理由）、ADR を置く。
- AGENTS.md を 200 行未満の正本として保ち、CLAUDE.md は `@AGENTS.md` で参照するだけにする。
- 機械判定できるものは `scripts/check-constraints.mjs` と `__tests__/harness/` に追加する。

取り入れないもの（LLM による AI スキャン、CBOM、コンテナ／IaC スキャン、組織管理リポジトリ、研修、DS-920 手続き等）は `docs/` の対応表に理由を記録する。

## Capabilities

### New Capabilities
- `dev-governance`: AI 駆動開発のガバナンス。CI の自動検査、AI エージェントの権限と監査ログ、PR レビュー観点、AI 利用の記録、指示ファイルの管理を定める。

### Modified Capabilities
<!-- なし -->

## Impact

- `.github/workflows/`（ci.yml 変更、codeql.yml 追加）、`.github/dependabot.yml`、`.github/pull_request_template.md`
- `.claude/settings.json`、`.claude/hooks/`、`.gitignore`
- `scripts/check-constraints.mjs`、`__tests__/harness/`
- `docs/`（新規）、`AGENTS.md`
- 追加の実行時依存はなし。SBOM 生成は `npx` で都度取得する。課金は発生しない（公開リポジトリの無料枠のみ）。
