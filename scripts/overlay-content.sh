#!/usr/bin/env bash
# Composes the content branch over the checked-out tree: origin/content in
# CI and deploy, and the local fallback when no .content worktree exists.
set -euo pipefail

if git fetch origin content 2>/dev/null; then
  # Clear first so files deleted on the content branch do not linger.
  rm -rf src/content
  git restore --source=origin/content --worktree src/content
  echo "Overlaid origin/content"
else
  echo "::warning::No content branch found; building without the content overlay"
fi
