# rishi.sh

A dual-mode portfolio: an interactive terminal and a conventional "Bulletuin" interface, both rendered from the same local content.

---

## Overview

**rishi.sh** is my personal portfolio, built around two presentations of one identity:

- **Bulletuin** (`/`, `/bulletuin/*`) — the default multi-page, terminal-styled interface with tabs, cards and detail dialogs.
- **Terminal** (`/terminal`) — a command-driven session with persistent history.

Both modes read from `src/content/`, so projects, posts, links and bio text are edited once and appear everywhere.

---

## Modes

### Terminal

A simulated shell inside a single page. Commands are parsed, executed and appended to a session log; the terminal expands from the boot screen on the first command.

- Command history (↑ / ↓)
- Tab autocomplete with ghost preview
- Flag parsing per command
- Rich HTML output inside terminal frames
- Live GitHub repository listing for the `projects` index

### Bulletuin

Terminal-_inspired_, not a TUI: typography, ASCII art and animation do the work instead of a prompt.

- Seven switchable color palettes (acid lime by default), persisted in `localStorage`
- Viewport-locked shell: navbar, scrollable content, auto-hiding footer
- Animated glyph-beam canvas backdrop
- Project category tabs, card grid and native `<dialog>` detail overlays
- Grouped resources directory
- About and contact content shared with terminal mode

---

## Commands

| Command    | Purpose                                                     |
| ---------- | ----------------------------------------------------------- |
| `help`     | Command index and per-command docs                          |
| `about`    | Background, focus and links                                 |
| `whoami`   | Identity block shared with the Bulletuin home page          |
| `neofetch` | System-style summary                                        |
| `projects` | Live GitHub repos; `projects <repo>` for local detail       |
| `blog`     | Post index; `blog <id\|slug>` for a post                    |
| `contact`  | Contact links; `--github`, `--linkedin`, `--email` open one |
| `resume`   | Open the resume PDF                                         |
| `cls`      | Clear the session log                                       |

Keyboard: ↑/↓ history, TAB autocomplete, Ctrl/Cmd+I to focus the prompt.

---

## Content

```
src/content/
├── about/index.md        bio, meta rows and sections
├── blog/index.json       local post data
├── contact/index.md      links shared by command and page
├── projects/*.md         one project per file
└── resources/*.json      one resource group per file
```

- Markdown entries use frontmatter plus `##` sections.
- Project group ids come from `src/lib/content/projectGroups.ts`; add, remove or rename a tab there.
- `about-index.md`, `resources-index.json` and `project-template.md` are reference examples.

---

## Tech Stack

- Astro 7
- Tailwind CSS v4
- TypeScript
- Bun
- Terminus webfont
- Vercel (deployment)

---

## Structure

```
src/
├── components/
│   ├── bulletuin/   cards, nav, theme picker, hero, intro
│   └── terminal/    boot screen, terminal window
├── layouts/         Layout.astro, BulletuinLayout.astro
├── lib/
│   ├── content/     shared adapters and card metrics
│   ├── terminal/    command engine and renderers
│   └── bulletuin/   theme, footer and project page behavior
├── pages/
│   ├── bulletuin/   home, projects, blog, resources, about, contact
│   └── terminal/    terminal route
└── styles/          global.css, BootScreen.css, bulletuin.css
```

---

## Design Principles

### Interaction over visuals

The terminal is driven by behavior, not decoration.

### One content source

Both modes consume the same records; each mode owns its rendering.

### Progressive disclosure

`projects` → `projects machina`; project tab → card → dialog.

### Minimalism

No frontend framework, no shell emulation, no unnecessary dependencies.

### Performance

Static delivery, client-side command execution, and no runtime content fetch beyond the GitHub listing.

---

## Scope

Included:

- Terminal engine with history, autocomplete and flags
- Bulletuin multi-page interface with themes and dialogs
- Shared local content layer
- Static, deployment-ready build

Not included (by design):

- Full shell emulation (pipes, processes, PTY)
- Complex filesystem simulation
- Heavy frontend frameworks
- A CMS or database

---

## Development

```bash
bun install
bun run dev       # local dev server
bun run build     # static build
bunx astro check  # type and Astro checks
```

See [deployment.md](./deployment.md) for the CI/CD and Vercel setup.

---

## Philosophy

This project treats a portfolio as a system to interact with rather than a page to browse.
