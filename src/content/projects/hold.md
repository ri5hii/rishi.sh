---
name: "Hold"
repo: "Hold"
url: "https://github.com/ri5hii/Hold"
description: "Local-first dashboard for the state of every git repository on your machine"
tags: ["Go", "Git", "CLI", "Developer Tools"]
groups: [personal]
order: 6
links: []
intro: |
  Hold keeps a registry of local repositories and reports their state in one place: dirty trees, unpushed commits, stashes and branches.

  It reads .git directly, so it needs no network, no daemon and no git binary at runtime.
---

## What It Does
- Tracks multiple local repositories through a single registry
- Surfaces dirty working trees, unpushed commits, stashes and branch state
- Serves the same data to a CLI, a local HTTP API and future TUI/web clients
- Works fully offline by parsing repository metadata itself

## Architecture
- One Go binary plays every role: backend, CLI and future UI clients
- The backend owns the registry and parsing; clients stay thin
- Layered .git parser: gitdir discovery, refs and config, index, working tree, object database, stashes and operation markers
- Registry is written atomically under $XDG_CONFIG_HOME/hold/config.json

## Highlights
- No libgit2 and no git binary at runtime
- Differential tests compare output against git status --porcelain=v2 and git rev-list
- JSON output is the stable machine-readable contract
- Auto-spawned backend with an explicit --no-spawn escape hatch

## Status
- v0.0.5 is the first complete CLI release
- TUI and web UI are the next milestones
