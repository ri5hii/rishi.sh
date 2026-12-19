// Tests for the content branch git helpers against a throwaway repository.
import { afterEach, beforeEach, expect, test } from "bun:test";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  cleanup,
  commit,
  diffstat,
  init,
  prepare,
  publish,
  status,
  sync,
} from "./lib/contentGit";

let dir = "";
let repo = "";
let remote = "";

// Runs git in a fixture repo and fails loudly on error.
const run = (args: string[], cwd: string): string => {
  const result = Bun.spawnSync(["git", ...args], {
    cwd,
    stdout: "pipe",
    stderr: "pipe",
  });
  if (result.exitCode !== 0) {
    throw new Error(`git ${args.join(" ")}: ${result.stderr.toString()}`);
  }
  return result.stdout.toString().trim();
};

const worktree = () => join(repo, ".content");

// Initializes and attaches the content worktree for tests that need one.
const setup = () => {
  const initialized = init({ repoRoot: repo });
  if (!initialized.ok) throw new Error(initialized.error);
  const prepared = prepare({ repoRoot: repo });
  if (!prepared.ok) throw new Error(prepared.error);
  return prepared;
};

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "content-git-"));
  repo = join(dir, "repo");
  remote = join(dir, "remote.git");
  mkdirSync(repo);
  run(["init", "-b", "main"], repo);
  run(["config", "user.name", "Test"], repo);
  run(["config", "user.email", "test@example.com"], repo);
  run(["config", "commit.gpgsign", "false"], repo);
  mkdirSync(join(repo, "src/content/about"), { recursive: true });
  writeFileSync(join(repo, "src/content/about/index.md"), "# About\n");
  run(["add", "-A"], repo);
  run(["commit", "-m", "init"], repo);
  run(["init", "--bare", remote], dir);
  run(["remote", "add", "origin", remote], repo);
  run(["push", "-u", "origin", "main"], repo);
});

afterEach(() => {
  cleanup({ repoRoot: repo });
  rmSync(dir, { recursive: true, force: true });
});

test("prepare asks for init when no content branch exists", () => {
  const result = prepare({ repoRoot: repo });
  expect(result.ok).toBe(true);
  if (!result.ok) return;
  expect(result.data.needsInit).toBe(true);
  expect(result.data.attached).toBe(false);
  expect(existsSync(worktree())).toBe(false);
});

test("init seeds the content branch and refuses to run twice", () => {
  const first = init({ repoRoot: repo });
  expect(first.ok).toBe(true);
  if (!first.ok) return;
  expect(first.data.files).toBe(1);
  expect(run(["show", "content:src/content/about/index.md"], repo)).toBe(
    "# About",
  );

  expect(init({ repoRoot: repo }).ok).toBe(false);
});

test("init refuses a missing or dirty seed", () => {
  rmSync(join(repo, "src/content"), { recursive: true, force: true });
  expect(init({ repoRoot: repo }).ok).toBe(false);

  mkdirSync(join(repo, "src/content/about"), { recursive: true });
  writeFileSync(join(repo, "src/content/about/index.md"), "# About\n");
  writeFileSync(join(repo, "src/content/about/dirty.md"), "dirty\n");
  expect(init({ repoRoot: repo }).ok).toBe(false);
});

test("prepare attaches idempotently after init", () => {
  const first = setup();

  const second = prepare({ repoRoot: repo });
  expect(second.ok).toBe(true);
  if (!second.ok) return;
  expect(second.data.attached).toBe(true);
  expect(second.data.createdWorktree).toBe(false);
  expect(second.data.head).toBe(first.data.head);
});

test("prepare fetches a remote-only content branch", () => {
  setup();
  const pushed = publish({ repoRoot: repo, push: true });
  expect(pushed.ok).toBe(true);

  cleanup({ repoRoot: repo });
  run(["branch", "-D", "content"], repo);
  run(["update-ref", "-d", "refs/remotes/origin/content"], repo);

  const result = prepare({ repoRoot: repo });
  expect(result.ok).toBe(true);
  if (!result.ok) return;
  expect(result.data.attached).toBe(true);
  expect(result.data.needsInit).toBe(false);
  expect(result.data.createdWorktree).toBe(true);
});

test("status and diffstat report worktree changes", () => {
  setup();
  writeFileSync(
    join(worktree(), "src/content/about/index.md"),
    "# About\n\nMore.\n",
  );
  writeFileSync(join(worktree(), "src/content/about/extra.md"), "extra\n");

  const current = status({ repoRoot: repo });
  expect(current.ok).toBe(true);
  if (!current.ok) return;
  expect(current.data.dirty).toBe(true);
  expect(current.data.files.map((file) => file.status).sort()).toEqual([
    "modified",
    "untracked",
  ]);

  const stats = diffstat({ repoRoot: repo });
  expect(stats.ok).toBe(true);
  if (!stats.ok) return;
  expect(stats.data.untracked).toBe(1);
  expect(stats.data.insertions).toBeGreaterThan(0);
});

test("commit returns the created sha", () => {
  setup();
  writeFileSync(
    join(worktree(), "src/content/about/index.md"),
    "# About\n\nMore.\n",
  );

  const result = commit("content: update about", { repoRoot: repo });
  expect(result.ok).toBe(true);
  if (!result.ok) return;
  expect(result.data.subject).toBe("content: update about");
  expect(result.data.files).toBe(1);
  expect(run(["cat-file", "-e", result.data.sha], repo)).toBe("");
});

test("commit rejects an empty worktree", () => {
  setup();
  expect(commit("content: nothing", { repoRoot: repo }).ok).toBe(false);
});

test("publish is a dry run unless push is set", () => {
  setup();
  writeFileSync(
    join(worktree(), "src/content/about/index.md"),
    "# About\n\nMore.\n",
  );
  commit("content: update", { repoRoot: repo });

  const dry = publish({ repoRoot: repo });
  expect(dry.ok).toBe(true);
  if (!dry.ok) return;
  expect(dry.data.dryRun).toBe(true);
  expect(dry.data.pushed).toBe(false);
  // The seeded init commit plus the update, since the remote branch is absent.
  expect(dry.data.ahead).toBe(2);

  const remoteRef = Bun.spawnSync(
    ["git", "rev-parse", "--verify", "--quiet", "refs/heads/content"],
    { cwd: remote, stdout: "pipe", stderr: "pipe" },
  );
  expect(remoteRef.exitCode).not.toBe(0);
});

test("publish --push updates the remote content branch", () => {
  setup();
  writeFileSync(
    join(worktree(), "src/content/about/index.md"),
    "# About\n\nMore.\n",
  );
  const saved = commit("content: update", { repoRoot: repo });
  if (!saved.ok) throw new Error("commit failed");

  const pushed = publish({ repoRoot: repo, push: true });
  expect(pushed.ok).toBe(true);
  if (!pushed.ok) return;
  expect(pushed.data.pushed).toBe(true);
  expect(pushed.data.dryRun).toBe(false);
  expect(run(["rev-parse", "refs/heads/content"], remote)).toBe(saved.data.sha);
});

test("publish --push rebases when the remote content branch moved", () => {
  setup();
  writeFileSync(
    join(worktree(), "src/content/about/index.md"),
    "# About\n\nMore.\n",
  );
  commit("content: first", { repoRoot: repo });
  expect(publish({ repoRoot: repo, push: true }).ok).toBe(true);

  // Advance the content branch from a second clone.
  const other = join(dir, "other");
  run(["clone", remote, other], dir);
  run(["config", "user.name", "Other"], other);
  run(["config", "user.email", "other@example.com"], other);
  run(["config", "commit.gpgsign", "false"], other);
  run(["checkout", "content"], other);
  writeFileSync(join(other, "src/content/about/other.md"), "other\n");
  run(["add", "-A"], other);
  run(["commit", "-m", "content: other"], other);
  run(["push", "origin", "content"], other);

  // Local commit on top of an older remote head.
  writeFileSync(join(worktree(), "src/content/about/local.md"), "local\n");
  expect(commit("content: local", { repoRoot: repo }).ok).toBe(true);

  const result = publish({ repoRoot: repo, push: true });
  expect(result.ok).toBe(true);
  if (!result.ok) return;
  expect(result.data.rebased).toBe(true);
  expect(result.data.attempts).toBe(1);
  expect(result.data.pushed).toBe(true);
});

test("sync fast-forwards a clean worktree", () => {
  setup();
  expect(publish({ repoRoot: repo, push: true }).ok).toBe(true);

  const other = join(dir, "other");
  run(["clone", remote, other], dir);
  run(["config", "user.name", "Other"], other);
  run(["config", "user.email", "other@example.com"], other);
  run(["config", "commit.gpgsign", "false"], other);
  run(["checkout", "content"], other);
  writeFileSync(join(other, "src/content/about/other.md"), "other\n");
  run(["add", "-A"], other);
  run(["commit", "-m", "content: other"], other);
  run(["push", "origin", "content"], other);

  const result = sync({ repoRoot: repo });
  expect(result.ok).toBe(true);
  if (!result.ok) return;
  expect(result.data.updated).toBe(true);
  expect(result.data.behind).toBe(1);
  expect(existsSync(join(worktree(), "src/content/about/other.md"))).toBe(true);
});

test("cleanup is idempotent", () => {
  setup();

  const first = cleanup({ repoRoot: repo });
  expect(first.ok).toBe(true);
  if (!first.ok) return;
  expect(first.data.removed).toBe(true);
  expect(existsSync(worktree())).toBe(false);

  const second = cleanup({ repoRoot: repo });
  expect(second.ok).toBe(true);
  if (!second.ok) return;
  expect(second.data.removed).toBe(false);
});
