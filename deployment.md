# Deployment

How rishi.sh builds and deploys, and how to replicate the setup in another Astro project.

## Shape of the pipeline

- The app is a static Astro build. `astro build` writes everything to `dist/`.
- Vercel serves `dist/`. The Vercel build integration is limited to **pull request previews**.
- Production deploys run from GitHub Actions (`.github/workflows/deploy.yml`) on pushes to the `content` branch, or manually via `workflow_dispatch`.
- Content lives on an orphan `content` branch. The deploy workflow checks out `main`, then overlays `content` into `src/content/` before building, so content and code ship together without sharing history.

```
content push ──▶ deploy.yml ──▶ overlay main + content ──▶ astro check ──▶ vercel build ──▶ vercel deploy --prebuilt --prod
pull request ──▶ ci.yml ──▶ overlay (if content exists) ──▶ astro check ──▶ astro build
pull request ──▶ Vercel dashboard preview (PR only)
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

### 4. Turn off automatic production deploys

In the Vercel project settings, disable production auto-deploy (or restrict the Git integration to pull request previews). Otherwise Vercel and the workflow both deploy each push.

### 5. Create and protect the content branch

```bash
bun run content:git init
git -C .content push -u origin content
```

Then protect `content` on GitHub (no force-push, no deletion).

## Workflows

| File                                     | Purpose                                                                            |
| ---------------------------------------- | ---------------------------------------------------------------------------------- |
| `.github/workflows/ci.yml`               | Validate pushes and PRs: overlay content if present, install, `astro check`, build |
| `.github/workflows/deploy.yml`           | Production deploy on `content` pushes (and manual runs)                            |
| `.github/workflows/guard-content-pr.yml` | Closes PRs whose head is `content`; content ships through the deploy workflow      |
| `scripts/overlay-content.sh`             | Composes `origin/content` over the checkout for both workflows                     |

Deploy steps, in order:

```bash
bunx vercel pull --yes --environment=production
bunx vercel build --prod
bunx vercel deploy --prebuilt --prod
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

## Rollback

- Content: `git revert <sha>` on `content`, which redeploys on push.
- Product: Vercel's instant rollback, or revert on `main` and dispatch the deploy workflow.

## Replicating it in another project

1. Keep content in a dedicated directory (`src/content` here) and read it only through one adapter layer.
2. Create the orphan content branch and protect it.
3. Copy `scripts/overlay-content.sh`, `deploy.yml` and `ci.yml`; adjust the content path if needed.
4. Create the Vercel token, add the three secrets, and disable Vercel production auto-deploy.
5. Keep a committed content snapshot if you want dashboard PR previews to keep working.

## Troubleshooting

- **`vercel pull` fails**: the token scope, `VERCEL_ORG_ID` or `VERCEL_PROJECT_ID` is wrong.
- **Commit fails with `ssh_askpass` / passphrase errors**: git commit signing is configured but no agent is available. The content helpers commit with `-c commit.gpgsign=false`; for manual commits, load the key first (`eval $(ssh-agent -c) && ssh-add ~/.ssh/id_ed25519` in fish).
- **Preview has no content**: the Vercel PR preview builds the PR branch as-is; it does not run the content overlay. Keep `src/content` committed, or deploy previews through the CLI workflow.
- **First CLI deployment**: Vercel treats a project's first deployment as production even without `--prod`; deploy production once before previews.
