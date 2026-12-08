#!/usr/bin/env bash
# 編集されたファイルだけを素早く検査する。exit 2 の stderr は Claude に返る。
cd "$CLAUDE_PROJECT_DIR" || exit 0

file=$(jq -r '.tool_input.file_path // empty')
case "$file" in
  "$CLAUDE_PROJECT_DIR"/*) rel=${file#"$CLAUDE_PROJECT_DIR"/} ;;
  *) exit 0 ;;
esac

case "$rel" in
  infra/*.tf | ai-service/pyproject.toml)
    output=$(node scripts/check-constraints.mjs 2>&1) || { echo "$output" >&2; exit 2; }
    ;;
  node_modules/* | app/generated/* | .next/*) ;;
  *.ts | *.tsx | *.js | *.mjs)
    output=$(npx --no-install eslint --no-warn-ignored "$rel" 2>&1) || { echo "$output" >&2; exit 2; }
    ;;
esac
exit 0
