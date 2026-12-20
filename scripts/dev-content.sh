#!/usr/bin/env bash
# Composes local content for `bun dev` without blocking it. Prefers the
# .content worktree (including uncommitted edits), fast-forwards it only when
# that is safe, and falls back to the origin overlay when it is not attached.
set -euo pipefail

content=".content/src/content"

if [ ! -d "$content" ]; then
  bash scripts/overlay-content.sh
  exit 0
fi

# Sync is best-effort: it refuses to run on dirty or diverged worktrees, and
# local content should win in those cases rather than stopping the dev server.
if ! bun run content:sync; then
  echo "dev-content: not syncing (using local .content as-is)"
fi

rm -rf src/content
cp -a "$content/." src/content/
echo "dev-content: overlaid local .content worktree"
