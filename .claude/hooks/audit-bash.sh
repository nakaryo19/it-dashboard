#!/usr/bin/env bash
# AI が実行した Bash コマンドを、時刻つきでローカルの監査ログに追記する（DS-930 1.4.3）。
# コマンドに秘密が含まれうるため、ログは .claude/logs/（gitignore 済み）に置き Git に載せない。
# 記録の失敗で作業を止めない。
cd "$CLAUDE_PROJECT_DIR" || exit 0

command=$(jq -r '.tool_input.command // empty' | tr '\n\t' '  ')
[ -z "$command" ] && exit 0

mkdir -p .claude/logs
printf '%s\t%s\n' "$(date '+%Y-%m-%dT%H:%M:%S%z')" "$command" >> .claude/logs/ai-commands.log
exit 0
