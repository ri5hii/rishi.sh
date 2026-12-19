#!/usr/bin/env bash
# Composes the content branch over the checked-out tree for CI builds.
set -euo pipefail

if git fetch origin content 2>/dev/null; then
  git restore --source=origin/content --worktree src/content
  echo "Overlaid origin/content"
else
  echo "No content branch yet; using committed content"
fi
