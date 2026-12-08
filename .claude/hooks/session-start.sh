#!/usr/bin/env bash
# openspec の skill は `openspec` コマンドを直接呼ぶため、
# devDependency で固定した版を PATH に通す。
if [ -n "$CLAUDE_ENV_FILE" ]; then
  printf 'export PATH="%s/node_modules/.bin:$PATH"\n' "$CLAUDE_PROJECT_DIR" >>"$CLAUDE_ENV_FILE"
fi
exit 0
