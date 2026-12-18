---
# Copy this file to public/content/projects/<slug>.md and fill in the fields.
# Author plain markdown only: no HTML, no CSS class names.
# Each "## Heading" becomes one card in terminal mode and one section in Bulletuin.
name: Project Name
repo: repo-name # must match the live GitHub repo name
url: https://github.com/ri5hii/repo-name
description: One-line project description
tags: [Go, CLI]
groups: [personal] # ids from src/lib/content/projectGroups.ts
excluded: false # set true to hide from Bulletuin project tabs
order: 10 # lower numbers sort first
links: [] # optional: [{ label: Live site, href: https://example.com }]
intro: |
  Short plain-text introduction shown in both detail views.
  Line breaks are preserved; markdown is not rendered here.
---

## Section Title

- First point
- Second point
- Nested items work too:
  - Child point
  - Child point

## Another Section

- Plain paragraphs, lists, links and inline `code` all render in both modes.
