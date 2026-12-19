---
name: ChaoSwap
repo: ChaoSwap
url: https://github.com/ri5hii/ChaoSwap
description: Terminal chess variant with a chaos swap mechanic
tags: [Go, Bubble Tea, Chess, TUI]
groups: [personal]
order: 4
intro: |
  Terminal chess variant with a chaos swap mechanic.

  Each turn you can play normally or gamble on the engine swapping two of your own pieces. Built in Go with Bubble Tea as a study in game-engine design and TUI work.
---

## Core Features
- Full chess engine with castling, en passant, promotion, and draw detection
- Chaos swap mode — engine randomly swaps two friendly pieces
- Swap legality checking with 5-rule validation
- Interactive TUI with board rendering and move log
- Undo support for both normal moves and chaos swaps

## Tech Stack
- Go
- Bubble Tea (TUI framework)
- Lipgloss (terminal styling)

## Chaos Swap Rules
- Must swap two friendly pieces of different types
- King cannot swap from its home file or leave check
- Pawns cannot swap to the back or promotion rank
- Swapped pieces must have different legal move counts
- Castling rights revoked if a rook leaves its corner square

## Versioning
- v0.1 — initial documentation and game rules
- v0.2 — chaos engine tests and swap mechanics
- v0.3 — TUI integration, board rendering, mode switching
- v0.4 — in-progress
