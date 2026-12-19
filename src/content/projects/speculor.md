---
name: "Speculor"
repo: "Speculor"
url: "https://github.com/ri5hii/Speculor"
description: "SVG profile widgets for GitHub READMEs: stats, languages, streaks, activity and more"
tags: ["TypeScript", "SVG", "GitHub API", "Vercel"]
groups: [personal]
order: 8
links: [{"label": "Website", "href": "https://speculor-smoky.vercel.app"}]
intro: |
  A widget platform that renders GitHub profile data as embeddable SVG cards. Drop an endpoint URL into a README and the card updates itself.

  Every widget supports themes and URL-level customization, so there is no account or build step.
---

## Widgets
- Stats card: commits, PRs, issues, stars, contributions and rank
- Top languages with nine layout options
- Contribution streak, activity graph and sparkline
- Trophy badges and pinned-repository showcase
- Compact mini badge for a single metric

## Customization
- 18 built-in themes, including tokyonight, dracula, gruvbox and catppuccin
- Per-widget URL params for colors, borders, radius, locale and layout
- Sensible defaults with cacheable SVG responses

## Deployment
- Runs on Vercel as a serverless endpoint
- Optional GITHUB_TOKEN raises API rate limits
- CACHE_SECONDS tunes response caching
