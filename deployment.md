# Deployment

How rishi.sh builds and deploys, and how to replicate the setup in another Astro project.

> **Production ships only through `deploy.yml`.** Vercel's Git integration must never
> promote a build to the production domain: it runs no content overlay and none of the
> workflow's checks. Its Ignored Build Step skips production and `content` builds, so
> only pull request previews build there. If production ever shows empty content, the
> domain is pointing at a Vercel Git deployment: fix the ignore step, then dispatch
> `deploy` from `main` to re-alias the contentful build.

## Shape of the pipeline

- The app is a static Astro build. `astro build` writes everything to `dist/`, and Vercel serves that output.
- Content lives on an orphan `content` branch. Every workflow composes the tree at checkout time: the checked-out branch plus `origin/content` overlaid into `src/content/`, so content and code ship together without sharing history.
- `ci.yml` validates every branch push except `content` and every pull request: overlay, `bun test`, `astro check`, `astro build`.
- Production deploys run from `deploy.yml` on `content` pushes (checkout `main`) or manually via `workflow_dispatch` (checkout the selected ref): overlay, `bun test`, `astro check`, then `vercel pull`, `vercel build --prod` and `vercel deploy --prebuilt --prod`. Pushes to `main` only run CI; code ships by dispatching the deploy workflow after a version-branch merge.
- Vercel's Git integration is limited to pull request previews: its Ignored Build Step skips production and `content` builds. Previews get no content overlay, so the optional collections render empty.
- PRs whose head is `content` are closed by `guard-content-pr.yml`; content ships through the deploy workflow instead.

```
content push ──▶ deploy.yml (checkout main) ──▶ overlay content ──▶ bun test ──▶ astro check ──▶ vercel build ──▶ vercel deploy --prebuilt --prod
manual dispatch ──▶ deploy.yml (checkout ref) ──▶ overlay content ──▶ same production steps
branch push / PR ──▶ ci.yml ──▶ overlay (if content exists) ──▶ bun test ──▶ astro check ──▶ astro build
PR (Vercel Git) ──▶ preview deployment (no content overlay; production and content builds skipped)
content-headed PR ──▶ guard-content-pr.yml ──▶ closed
```

## Prerequisites

- A GitHub repository and a Vercel account/project connected to it.
- Bun installed locally (`bun install`).
- The repo checked out with the `content` branch available.

## One-time setup

### 1. Create the project on Vercel

Import the repository in the Vercel dashboard, or link it from the CLI:

```bash
bun install
bunx vercel link
cat .vercel/project.json   # { "orgId": "...", "projectId": "..." }
```

`.vercel/` is gitignored.

### 2. Create an access token

1. Open <https://vercel.com/account/tokens>.
2. Name it, pick a scope (**Full Account** for personal projects, or a single project), set an expiry, and create it.
3. Copy it once; it cannot be shown again.

### 3. Add GitHub secrets

```bash
gh secret set VERCEL_TOKEN
gh secret set VERCEL_ORG_ID   #org_id can be furnished with team_id from vercel dashboard.
gh secret set VERCEL_PROJECT_ID
```

A personal account has no team, but `VERCEL_ORG_ID` is still required: it is the account ID that owns the project.

### 4. Limit Vercel's Git integration to previews

Set the Ignored Build Step (Settings → Git) so only previews build:

```bash
if [ "$VERCEL_ENV" = "production" ] || [ "$VERCEL_GIT_COMMIT_REF" = "content" ]; then exit 0; else exit 1; fi
```

Exit 0 skips the build; anything else builds it. These variables require "Automatically expose System Environment Variables" (Settings → Environment Variables).

### 5. Create and protect the content branch

```bash
bun run content:git init
git -C .content push -u origin content
```

Then protect `content` on GitHub (no force-push, no deletion).

## Workflows

| File                                     | Purpose                                                                                     |
| ---------------------------------------- | ------------------------------------------------------------------------------------------- |
| `.github/workflows/ci.yml`               | Validate pushes (except `content`) and PRs: overlay content if present, test, check, build   |
| `.github/workflows/deploy.yml`           | Production deploy on `content` pushes and manual dispatch                                   |
| `.github/workflows/guard-content-pr.yml` | Closes PRs whose head is `content`; content ships through the deploy workflow               |
| `scripts/overlay-content.sh`             | Composes `origin/content` over the checkout for CI and deploy                               |
| `scripts/dev-content.sh`                 | Composes local `.content` over `src/content` for `bun dev`                                   |

Deploy steps, in order (the Vercel CLI is pinned):

```bash
bunx vercel@69.6.0 pull --yes --environment=production
bunx vercel@69.6.0 build --prod
bunx vercel@69.6.0 deploy --prebuilt --prod
```

`vercel build` runs the project's build command against the combined tree on the CI runner; `deploy --prebuilt` uploads that output without rebuilding.

## Content workflow

```bash
bun run content:sync    # fast-forward the local content worktree
bun run content:edit    # open $EDITOR, commit, optionally push
bun run content:check   # compose main + content in a temp tree and build it
bun run content:git ... # low-level helpers: prepare, status, diffstat, commit, publish, cleanup
```

`content:edit` is interactive. In scripts, pass `-m "message"` and `--push`.

## Local development

`bun dev` runs `scripts/dev-content.sh` first:

- If the `.content` worktree is attached, it fast-forwards it when that is safe (`content:sync`, which only runs on a clean worktree that is behind) and copies it over `src/content/`. Uncommitted edits are included, since the local worktree wins over `origin/content`.
- If the worktree is dirty, ahead or diverged, sync is skipped with a message and the dev server still starts.
- If `.content` is not attached, it falls back to `scripts/overlay-content.sh`, which overlays `origin/content` (or continues without content if the branch does not exist).

`src/content/` is a disposable build input: edit content in `.content/` (or through `content:edit`), never in `src/content/`. On branches that still track `src/content/` from before it was untracked (`v0.3.x`), the overlay appears as modified tracked files; do not commit them.

## Rollback

- Content: `git revert <sha>` on `content`, which redeploys on push.
- Product: Vercel's instant rollback, or revert on `main` and dispatch the deploy workflow.

## Replicating it in another project

1. Keep content in a dedicated directory (`src/content` here) and read it only through one adapter layer.
2. Create the orphan content branch and protect it.
3. Copy `scripts/overlay-content.sh`, `scripts/dev-content.sh`, `deploy.yml` and `ci.yml`; adjust the content path if needed.
4. Create the Vercel token, add the three secrets, and disable Vercel production auto-deploy.
5. Keep a committed content snapshot if you want dashboard PR previews to keep working.

## Troubleshooting

- **`vercel pull` fails**: the token scope, `VERCEL_ORG_ID` or `VERCEL_PROJECT_ID` is wrong.
- **Commit fails with `ssh_askpass` / passphrase errors**: git commit signing is configured but no agent is available. The content helpers commit with `-c commit.gpgsign=false`; for manual commits, load the key first (`eval $(ssh-agent -c) && ssh-add ~/.ssh/id_ed25519` in fish).
- **Preview has no content**: the Vercel PR preview builds the PR branch as-is; it does not run the content overlay. The collections are optional, so the preview renders empty instead of failing. Keep `src/content` committed, or deploy previews through the CLI workflow, if previews need content.
- **First CLI deployment**: Vercel treats a project's first deployment as production even without `--prod`; deploy production once before previews.
