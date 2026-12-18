---
name: rishi.sh
repo: rishi.sh
url: https://github.com/ri5hii/rishi.sh
description: Interactive terminal-driven portfolio
tags: [Astro, TypeScript, Tailwind, Bun]
groups: [personal]
order: 1
links:
  - label: Portfolio
    href: https://rishi.sh
intro: |
  Interactive terminal-driven portfolio and the site you are reading now.

  It pairs a command engine with a conventional Bulletuin UI, sharing the same local content across both modes.
---

## Tech Stack
- Astro (static-first, island architecture)
- TypeScript
- Tailwind CSS v4
- Bun
- Vanilla JS (no framework islands)
- Vercel (deployment)

## Commands
- whoami → profile card with avatar
- neofetch → ASCII art + system info
- about → skills, background, links
- projects → live GitHub repos + local project details
- blog → process/outcomes cards
- contact → email, LinkedIn, GitHub
- resume → opens PDF
- help → per-command docs with flags/examples

## Terminal UX
- ArrowUp/Down command history navigation
- Tab autocomplete with ghost preview
- Boot animation with character-by-character typing
- Session expansion on first command
- Ctrl/Cmd+I to focus prompt
- Mobile responsive with compact layout
- ASCII banner glitch animation

## Dual-Mode Architecture
- Terminal Mode (/ and /terminal):
  - Interactive CLI portfolio
  - Full command engine with dispatch
- Bulletuin UI Mode (/bulletuin/*):
  - Traditional multi-page layout
  - Nav tabs: Home, Projects, Blog, Resources, About, Contact
  - Terminus font, separate styling system
- Toggle button between modes in both headers

## Content Architecture
- GitHub API integration for live repo data
- Local markdown project collections under public/content
- Local blog posts with structured rendering
- About page as standalone HTML fragment
- HTML sanitization before DOM injection

## Versioning
- v0.1 — terminal shell, basic commands
- v0.2 — command hardening, autocomplete, history
- v0.3 — responsive output, content architecture
- v0.4 — bulletuin UI skeleton (in progress)
