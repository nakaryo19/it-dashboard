#!/usr/bin/env bash
# 作業終了時の検査。未コミットの変更がある領域だけを対象にし、
# 失敗した場合は exit 2 で Claude に差し戻す。
cd "$CLAUDE_PROJECT_DIR" || exit 0

# 差し戻した後の再終了では実行しない（無限ループ防止）。残った失敗は CI で検出する。
[ "$(jq -r '.stop_hook_active // false')" = "true" ] && exit 0

changed=$({ git diff --name-only HEAD; git ls-files --others --exclude-standard; } 2>/dev/null)
[ -z "$changed" ] && exit 0

failures=""
run() {
  local label=$1 output
  shift
  output=$("$@" 2>&1) || failures+="
## $label が失敗
$(printf '%s\n' "$output" | tail -n 40)
"
}

if grep -qE '\.(ts|tsx|js|mjs|mts|prisma)$|^package(-lock)?\.json$|^tsconfig\.json$' <<<"$changed"; then
  run "型チェック" npx --no-install tsc --noEmit
  run "ESLint" npm run --silent lint
  run "Jest" npm test --silent
fi

if grep -q '^ai-service/' <<<"$changed"; then
  # テストから実 API を叩かないよう、ダミーのキーで上書きする
  run "pytest" env OPENAI_API_KEY=dummy uv run --directory ai-service --frozen pytest -q
fi

if grep -qE '^(infra/|ai-service/pyproject\.toml)' <<<"$changed"; then
  run "制約チェック" node scripts/check-constraints.mjs
fi

if grep -q '^openspec/' <<<"$changed"; then
  run "openspec validate" env OPENSPEC_TELEMETRY=0 npx --no-install openspec validate --all --strict
fi

if [ -n "$failures" ]; then
  printf '完了前の検査に失敗しました。修正してください。\n%s' "$failures" >&2
  exit 2
fi
exit 0
