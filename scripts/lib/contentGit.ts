// Git choreography for the content branch: prepare a worktree, inspect it,
// commit changes and publish with structured results. Every operation returns
// an envelope so callers and tests can verify state without parsing git text.

import { cpSync, existsSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";

export type Envelope<T> =
  | { ok: true; command: string; data: T }
  | { ok: false; command: string; code: number; error: string };

export type ContentGitOptions = {
  repoRoot?: string;
  branch?: string;
  worktree?: string;
  remote?: string;
};

export type FileStatus =
  | "added"
  | "modified"
  | "deleted"
  | "renamed"
  | "untracked";

export type PreflightData = {
  root: string;
  currentBranch: string;
  branch: string;
  localBranchExists: boolean;
  remoteBranchExists: boolean;
  worktree: string;
  worktreeExists: boolean;
};

export type PrepareData = {
  branch: string;
  worktree: string;
  head: string | null;
  attached: boolean;
  needsInit: boolean;
  createdWorktree: boolean;
  base: string | null;
};

export type InitData = {
  branch: string;
  worktree: string;
  head: string;
  files: number;
  base: string | null;
};

export type SyncData = {
  branch: string;
  worktree: string;
  head: string;
  updated: boolean;
  ahead: number;
  behind: number;
};

export type StatusData = {
  branch: string;
  dirty: boolean;
  files: Array<{ path: string; status: FileStatus }>;
};

export type DiffstatData = {
  files: Array<{
    path: string;
    insertions: number | null;
    deletions: number | null;
  }>;
  insertions: number;
  deletions: number;
  untracked: number;
};

export type CommitData = { sha: string; subject: string; files: number };

export type PublishData = {
  remote: string;
  branch: string;
  pushed: boolean;
  dryRun: boolean;
  rebased: boolean;
  attempts: number;
  head: string;
  ahead: number;
  behind: number;
};

export type CleanupData = { removed: boolean; worktree: string };

type GitResult = { code: number; stdout: string; stderr: string };

type Context = {
  root: string;
  branch: string;
  remote: string;
  worktree: string;
};

// Runs git without a shell and captures its output.
const git = (args: string[], cwd: string): GitResult => {
  const result = Bun.spawnSync(["git", ...args], {
    cwd,
    stdout: "pipe",
    stderr: "pipe",
  });

  return {
    code: result.exitCode ?? 1,
    stdout: result.stdout?.toString().trim() ?? "",
    stderr: result.stderr?.toString().trim() ?? "",
  };
};

const ok = <T>(command: string, data: T): Envelope<T> => ({
  ok: true,
  command,
  data,
});

const fail = (command: string, code: number, error: string): Envelope<never> => ({
  ok: false,
  command,
  code,
  error,
});

// Resolves the repository root from options or the current directory.
const resolveRoot = (
  options: ContentGitOptions,
): { root: string } | { error: string } => {
  if (options.repoRoot) {
    const root = resolve(options.repoRoot);
    return existsSync(root)
      ? { root }
      : { error: `Repository path not found: ${root}` };
  }

  const result = git(["rev-parse", "--show-toplevel"], process.cwd());
  return result.code === 0
    ? { root: result.stdout }
    : { error: "Not inside a git repository." };
};

// Opens a resolved repository context or returns a failure envelope.
const open = (
  command: string,
  options: ContentGitOptions,
): Context | Envelope<never> => {
  const resolved = resolveRoot(options);
  if ("error" in resolved) return fail(command, 1, resolved.error);

  return {
    root: resolved.root,
    branch: options.branch ?? "content",
    remote: options.remote ?? "origin",
    worktree: resolve(resolved.root, options.worktree ?? ".content"),
  };
};

const isEnvelope = (value: Context | Envelope<never>): value is Envelope<never> =>
  "ok" in value;

const requireWorktree = (
  command: string,
  worktree: string,
): Envelope<never> | null =>
  existsSync(worktree)
    ? null
    : fail(command, 1, "Content worktree not found. Run prepare first.");

const mapXY = (xy: string): FileStatus => {
  if (xy.includes("R")) return "renamed";
  if (xy.includes("A")) return "added";
  if (xy.includes("D")) return "deleted";
  return "modified";
};

// Reports branch and worktree availability.
export const preflight = (
  options: ContentGitOptions = {},
): Envelope<PreflightData> => {
  const context = open("preflight", options);
  if (isEnvelope(context)) return context;

  const { root, branch, remote, worktree } = context;
  const current = git(["rev-parse", "--abbrev-ref", "HEAD"], root);
  const local = git(
    ["rev-parse", "--verify", "--quiet", `refs/heads/${branch}`],
    root,
  );
  const tracked = git(
    ["rev-parse", "--verify", "--quiet", `refs/remotes/${remote}/${branch}`],
    root,
  );

  return ok("preflight", {
    root,
    currentBranch: current.stdout || "HEAD",
    branch,
    localBranchExists: local.code === 0,
    remoteBranchExists: tracked.code === 0,
    worktree,
    worktreeExists: existsSync(worktree),
  });
};

// Attaches the content worktree without creating a branch. When no content
// branch exists it reports needsInit instead of seeding silently.
export const prepare = (
  options: ContentGitOptions = {},
): Envelope<PrepareData> => {
  const context = open("prepare", options);
  if (isEnvelope(context)) return context;

  const { root, branch, remote, worktree } = context;
  const remoteRef = `refs/remotes/${remote}/${branch}`;

  // Fetch first so a fresh clone can see the remote content branch.
  git(["fetch", remote, branch], root);

  const local =
    git(["rev-parse", "--verify", "--quiet", `refs/heads/${branch}`], root)
      .code === 0;
  const tracked =
    git(["rev-parse", "--verify", "--quiet", remoteRef], root).code === 0;
  const base = tracked ? git(["rev-parse", remoteRef], root).stdout : null;

  if (existsSync(worktree)) {
    const current = git(["rev-parse", "--abbrev-ref", "HEAD"], worktree).stdout;
    if (current !== branch) {
      return fail(
        "prepare",
        1,
        `Worktree is on "${current}", expected "${branch}".`,
      );
    }

    return ok("prepare", {
      branch,
      worktree,
      head: git(["rev-parse", "HEAD"], worktree).stdout,
      attached: true,
      needsInit: false,
      createdWorktree: false,
      base,
    });
  }

  if (!local && !tracked) {
    return ok("prepare", {
      branch,
      worktree,
      head: null,
      attached: false,
      needsInit: true,
      createdWorktree: false,
      base: null,
    });
  }

  const added = local
    ? git(["worktree", "add", worktree, branch], root)
    : git(
        ["worktree", "add", "-b", branch, worktree, `${remote}/${branch}`],
        root,
      );
  if (added.code !== 0) return fail("prepare", added.code, added.stderr);

  return ok("prepare", {
    branch,
    worktree,
    head: git(["rev-parse", "HEAD"], worktree).stdout,
    attached: true,
    needsInit: false,
    createdWorktree: true,
    base,
  });
};

// Explicitly seeds an orphan content branch from src/content. Refuses to run
// when a branch exists, the seed is missing/empty/dirty, or the worktree is busy.
export const init = (
  options: ContentGitOptions = {},
): Envelope<InitData> => {
  const context = open("init", options);
  if (isEnvelope(context)) return context;

  const { root, branch, remote, worktree } = context;

  if (existsSync(worktree)) {
    return fail("init", 1, "Content worktree already exists. Run prepare.");
  }
  if (
    git(["rev-parse", "--verify", "--quiet", `refs/heads/${branch}`], root)
      .code === 0
  ) {
    return fail("init", 1, `Branch ${branch} already exists. Run prepare.`);
  }
  git(["fetch", remote, branch], root);
  if (
    git(
      ["rev-parse", "--verify", "--quiet", `refs/remotes/${remote}/${branch}`],
      root,
    ).code === 0
  ) {
    return fail(
      "init",
      1,
      `Remote branch ${remote}/${branch} already exists. Run prepare.`,
    );
  }

  const source = join(root, "src/content");
  if (!existsSync(source)) {
    return fail("init", 1, `Seed directory not found: ${source}`);
  }

  const dirty = git(["status", "--porcelain", "--", "src/content"], root);
  if (dirty.code !== 0) return fail("init", dirty.code, dirty.stderr);
  if (dirty.stdout) {
    return fail("init", 1, "src/content has uncommitted changes.");
  }

  const added = git(["worktree", "add", "--detach", worktree, "HEAD"], root);
  if (added.code !== 0) return fail("init", added.code, added.stderr);

  const rollback = () => {
    git(["worktree", "remove", "--force", worktree], root);
    git(["branch", "-D", branch], root);
  };

  const orphan = git(["checkout", "--orphan", branch], worktree);
  if (orphan.code !== 0) {
    rollback();
    return fail("init", orphan.code, orphan.stderr);
  }

  git(["rm", "-rf", "."], worktree);
  mkdirSync(join(worktree, "src"), { recursive: true });
  cpSync(source, join(worktree, "src/content"), { recursive: true });
  git(["add", "-A"], worktree);

  const files = git(["diff", "--cached", "--name-only"], worktree)
    .stdout.split("\n")
    .filter(Boolean).length;
  if (!files) {
    rollback();
    return fail("init", 1, "Seed directory is empty.");
  }

  const committed = git(
    ["commit", "-m", "content: initialize content branch"],
    worktree,
  );
  if (committed.code !== 0) {
    rollback();
    return fail(
      "init",
      committed.code,
      committed.stderr || "Unable to initialize content branch.",
    );
  }

  return ok("init", {
    branch,
    worktree,
    head: git(["rev-parse", "HEAD"], worktree).stdout,
    files,
    base: null,
  });
};

// Fast-forwards the content worktree from the remote branch when clean.
export const sync = (
  options: ContentGitOptions = {},
): Envelope<SyncData> => {
  const context = open("sync", options);
  if (isEnvelope(context)) return context;

  const { branch, remote, worktree } = context;
  const missing = requireWorktree("sync", worktree);
  if (missing) return missing;

  const remoteRef = `refs/remotes/${remote}/${branch}`;
  git(["fetch", remote, branch], worktree);

  const head = git(["rev-parse", "HEAD"], worktree).stdout;
  if (
    git(["rev-parse", "--verify", "--quiet", remoteRef], worktree).code !== 0
  ) {
    return ok("sync", {
      branch,
      worktree,
      head,
      updated: false,
      ahead: 0,
      behind: 0,
    });
  }

  if (git(["status", "--porcelain"], worktree).stdout) {
    return fail("sync", 1, "Worktree has uncommitted changes.");
  }

  const counts = git(
    ["rev-list", "--left-right", "--count", `${remoteRef}...HEAD`],
    worktree,
  );
  let ahead = 0;
  let behind = 0;
  if (counts.code === 0) {
    const [remoteCount, localCount] = counts.stdout.split(/\s+/).map(Number);
    behind = remoteCount;
    ahead = localCount;
  }

  if (behind === 0) {
    return ok("sync", { branch, worktree, head, updated: false, ahead, behind });
  }
  if (ahead > 0) {
    return fail(
      "sync",
      1,
      "Content branch diverged; run publish --push or rebase manually.",
    );
  }

  const merged = git(["merge", "--ff-only", remoteRef], worktree);
  if (merged.code !== 0) return fail("sync", merged.code, merged.stderr);

  return ok("sync", {
    branch,
    worktree,
    head: git(["rev-parse", "HEAD"], worktree).stdout,
    updated: true,
    ahead: 0,
    behind,
  });
};

// Lists changed files in the content worktree.
export const status = (
  options: ContentGitOptions = {},
): Envelope<StatusData> => {
  const context = open("status", options);
  if (isEnvelope(context)) return context;

  const { branch, worktree } = context;
  const missing = requireWorktree("status", worktree);
  if (missing) return missing;

  const result = git(["status", "--porcelain=v2", "--branch"], worktree);
  if (result.code !== 0) return fail("status", result.code, result.stderr);

  const files: StatusData["files"] = [];
  for (const line of result.stdout.split("\n")) {
    if (!line || line.startsWith("#")) continue;

    const kind = line[0];
    if (kind === "?") {
      files.push({ path: line.slice(2).trim(), status: "untracked" });
      continue;
    }
    if (kind !== "1" && kind !== "2" && kind !== "u") continue;

    const parts = line.split(" ");
    const path =
      kind === "2"
        ? parts.slice(9).join(" ").split("\t")[0]
        : parts.slice(8).join(" ");

    files.push({ path, status: mapXY(line.slice(2, 4)) });
  }

  return ok("status", { branch, dirty: files.length > 0, files });
};

// Summarizes line changes plus untracked files.
export const diffstat = (
  options: ContentGitOptions = {},
): Envelope<DiffstatData> => {
  const context = open("diffstat", options);
  if (isEnvelope(context)) return context;

  const { worktree } = context;
  const missing = requireWorktree("diffstat", worktree);
  if (missing) return missing;

  const diff = git(["diff", "HEAD", "--numstat"], worktree);
  if (diff.code !== 0) return fail("diffstat", diff.code, diff.stderr);

  const files = diff.stdout
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const [insertions, deletions, ...path] = line.split("\t");
      return {
        path: path.join("\t"),
        insertions: insertions === "-" ? null : Number(insertions),
        deletions: deletions === "-" ? null : Number(deletions),
      };
    });

  const untracked = git(
    ["ls-files", "--others", "--exclude-standard"],
    worktree,
  )
    .stdout.split("\n")
    .filter(Boolean).length;

  return ok("diffstat", {
    files,
    insertions: files.reduce((sum, file) => sum + (file.insertions ?? 0), 0),
    deletions: files.reduce((sum, file) => sum + (file.deletions ?? 0), 0),
    untracked,
  });
};

// Stages everything and commits it on the content branch.
export const commit = (
  message: string,
  options: ContentGitOptions = {},
): Envelope<CommitData> => {
  if (!message.trim()) return fail("commit", 1, "Commit message is required.");

  const context = open("commit", options);
  if (isEnvelope(context)) return context;

  const { worktree } = context;
  const missing = requireWorktree("commit", worktree);
  if (missing) return missing;

  const added = git(["add", "-A"], worktree);
  if (added.code !== 0) return fail("commit", added.code, added.stderr);

  const staged = git(["diff", "--cached", "--name-only"], worktree)
    .stdout.split("\n")
    .filter(Boolean);
  if (!staged.length) return fail("commit", 1, "Nothing to commit.");

  const result = git(["commit", "-m", message], worktree);
  if (result.code !== 0) return fail("commit", result.code, result.stderr);

  return ok("commit", {
    sha: git(["rev-parse", "HEAD"], worktree).stdout,
    subject: git(["log", "-1", "--pretty=%s"], worktree).stdout,
    files: staged.length,
  });
};

// Publishes the content branch. Dry run unless push is true.
export const publish = (
  options: ContentGitOptions & { push?: boolean } = {},
): Envelope<PublishData> => {
  const context = open("publish", options);
  if (isEnvelope(context)) return context;

  const { branch, remote, worktree } = context;
  const missing = requireWorktree("publish", worktree);
  if (missing) return missing;

  const push = options.push ?? false;
  const remoteRef = `refs/remotes/${remote}/${branch}`;
  git(["fetch", remote, branch], worktree);

  const tracked = git(
    ["rev-parse", "--verify", "--quiet", remoteRef],
    worktree,
  );
  const hasRemote = tracked.code === 0;

  let ahead = 0;
  let behind = 0;
  if (hasRemote) {
    const counts = git(
      ["rev-list", "--left-right", "--count", `${remoteRef}...HEAD`],
      worktree,
    );
    if (counts.code === 0) {
      const [remoteCount, localCount] = counts.stdout.split(/\s+/).map(Number);
      behind = remoteCount;
      ahead = localCount;
    }
  } else {
    ahead =
      Number(git(["rev-list", "--count", "HEAD"], worktree).stdout) || 0;
  }

  let head = git(["rev-parse", "HEAD"], worktree).stdout;

  if (!push) {
    return ok("publish", {
      remote,
      branch,
      pushed: false,
      dryRun: true,
      rebased: false,
      attempts: 0,
      head,
      ahead,
      behind,
    });
  }

  if (ahead === 0 && behind === 0) {
    return ok("publish", {
      remote,
      branch,
      pushed: false,
      dryRun: false,
      rebased: false,
      attempts: 1,
      head,
      ahead,
      behind,
    });
  }

  let rebased = false;
  let attempts = 0;

  for (let attempt = 1; attempt <= 2; attempt++) {
    attempts = attempt;

    if (behind > 0) {
      const rebase = git(["rebase", remoteRef], worktree);
      if (rebase.code !== 0) {
        return fail("publish", rebase.code, rebase.stderr || "Rebase failed.");
      }
      rebased = true;
    }

    const result = git(["push", remote, `${branch}:${branch}`], worktree);
    if (result.code === 0) {
      head = git(["rev-parse", "HEAD"], worktree).stdout;
      return ok("publish", {
        remote,
        branch,
        pushed: true,
        dryRun: false,
        rebased,
        attempts,
        head,
        ahead,
        behind,
      });
    }

    if (attempt === 2) return fail("publish", result.code, result.stderr);

    git(["fetch", remote, branch], worktree);
    const counts = git(
      ["rev-list", "--left-right", "--count", `${remoteRef}...HEAD`],
      worktree,
    );
    if (counts.code === 0) {
      behind = Number(counts.stdout.split(/\s+/)[0]);
    }
  }

  return fail("publish", 1, "Push failed.");
};

// Removes the content worktree if it exists.
export const cleanup = (
  options: ContentGitOptions = {},
): Envelope<CleanupData> => {
  const context = open("cleanup", options);
  if (isEnvelope(context)) return context;

  const { root, worktree } = context;
  if (!existsSync(worktree)) {
    return ok("cleanup", { removed: false, worktree });
  }

  const result = git(["worktree", "remove", "--force", worktree], root);
  if (result.code !== 0) return fail("cleanup", result.code, result.stderr);

  return ok("cleanup", { removed: true, worktree });
};
