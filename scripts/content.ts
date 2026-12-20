// Content editing orchestrator: prepares the content worktree, hands it to
// $EDITOR, then commits and optionally publishes through the git helpers.

import {
  cpSync,
  existsSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, resolve, sep } from "node:path";
import { createInterface } from "node:readline/promises";
import {
  commit,
  diffstat,
  init,
  prepare,
  publish,
  status,
  sync,
  type Envelope,
  type PrepareData,
} from "./lib/contentGit";

const args = process.argv.slice(2);
const subcommand = args[0]?.startsWith("-") ? "edit" : (args[0] ?? "edit");
const rest = subcommand === args[0] ? args.slice(1) : args;

const flagValue = (flag: string) => {
  const index = rest.indexOf(flag);
  return index >= 0 ? rest[index + 1] : undefined;
};
const hasFlag = (flag: string) => rest.includes(flag);
const pathArg = rest.find(
  (arg, index) => !arg.startsWith("-") && rest[index - 1] !== "-m",
);

// Returns the envelope data or exits with its error.
const unwrap = <T>(result: Envelope<T>): T => {
  if (!result.ok) {
    console.error(`error: ${result.error}`);
    return process.exit(1);
  }
  return result.data;
};

// Asks one question on a fresh readline interface.
const ask = async (question: string): Promise<string> => {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return (await rl.question(question)).trim();
  } finally {
    rl.close();
  }
};

// Confirms a prompt with an explicit default.
const confirm = async (question: string, fallback = false): Promise<boolean> => {
  const answer = (await ask(question)).toLowerCase();
  if (!answer) return fallback;
  return answer === "y" || answer === "yes";
};

// Ensures the content worktree is attached, initializing on request.
const attach = async (): Promise<PrepareData> => {
  let prepared = unwrap(prepare({}));

  if (prepared.needsInit) {
    const shouldInit = await confirm(
      "No content branch found. Initialize it from src/content? [y/N] ",
    );
    if (!shouldInit) {
      console.log("aborted");
      process.exit(0);
    }

    const initialized = unwrap(init({}));
    console.log(
      `Initialized ${initialized.branch} with ${initialized.files} file(s).`,
    );
    prepared = unwrap(prepare({}));
  }

  if (!prepared.attached) {
    console.error("error: content worktree is not attached.");
    process.exit(1);
  }

  return prepared;
};

// Opens $EDITOR on the content directory or a single file.
const edit = async () => {
  const attached = await attach();
  const contentRoot = resolve(attached.worktree, "src/content");
  const target = resolve(contentRoot, pathArg ?? ".");

  if (target !== contentRoot && !target.startsWith(contentRoot + sep)) {
    console.error("error: path must stay inside the content directory.");
    process.exit(1);
  }

  const editor = process.env.EDITOR || process.env.VISUAL || "vi";
  const [bin, ...editorArgs] = editor.split(/\s+/).filter(Boolean);
  if (!bin) {
    console.error("error: $EDITOR is empty.");
    process.exit(1);
  }

  console.log(`Opening ${target} with ${editor}...`);
  const opened = Bun.spawnSync([bin, ...editorArgs, target], {
    stdio: ["inherit", "inherit", "inherit"],
  });
  if (opened.exitCode !== 0) {
    console.error(`error: editor exited with code ${opened.exitCode}.`);
    process.exit(1);
  }

  const changes = unwrap(status({}));
  if (!changes.dirty) {
    console.log("No content changes.");
    return;
  }

  const stats = diffstat({});
  console.log(`\n${changes.files.length} file(s) changed:`);
  for (const file of changes.files) {
    console.log(`  ${file.status.padEnd(9)} ${file.path}`);
  }
  if (stats.ok) {
    console.log(
      `  +${stats.data.insertions} -${stats.data.deletions} (${stats.data.untracked} untracked)`,
    );
  }

  const names = changes.files.slice(0, 3).map((file) => basename(file.path));
  const suggested = `content: update ${names.join(", ")}${changes.files.length > 3 ? "…" : ""}`;
  const message =
    flagValue("-m") ??
    ((await ask(`Commit message [${suggested}]: `)) || suggested);

  const committed = unwrap(commit(message, {}));
  console.log(`Committed ${committed.sha} (${committed.files} file(s)).`);

  const dry = unwrap(publish({}));
  console.log(
    `Remote ${dry.remote}/${dry.branch}: ahead ${dry.ahead}, behind ${dry.behind}.`,
  );

  const push =
    hasFlag("--push") || (await confirm("Push to the content branch? [y/N] "));
  if (!push) {
    console.log("Not pushed. Run `bun run content:git publish --push` when ready.");
    return;
  }

  const pushed = unwrap(publish({ push: true }));
  console.log(
    pushed.pushed
      ? `Pushed ${pushed.head}${pushed.rebased ? " (rebased)" : ""}.`
      : "Nothing to push.",
  );
};

// Fast-forwards the content worktree from the content branch.
const syncContent = () => {
  const prepared = unwrap(prepare({}));
  if (!prepared.attached) {
    console.log(
      "No content branch attached. Run `bun run content:edit` to initialize.",
    );
    return;
  }

  const result = unwrap(sync({}));
  console.log(
    result.updated ? `Synced to ${result.head}.` : "Already up to date.",
  );
};

// Builds a temporary main + content tree and validates it.
const checkContent = () => {
  const prepared = unwrap(prepare({}));
  if (!prepared.attached) {
    console.log(
      "No content branch attached. Run `bun run content:edit` to initialize.",
    );
    process.exit(1);
  }

  const root = process.cwd();
  const temp = mkdtempSync(join(tmpdir(), "rishi-content-check-"));
  const checkout = join(temp, "repo");

  const cleanupCheck = () => {
    Bun.spawnSync(["git", "worktree", "remove", "--force", checkout], {
      cwd: root,
      stdout: "ignore",
      stderr: "ignore",
    });
    rmSync(temp, { recursive: true, force: true });
  };

  console.log("Composing main + content...");
  const added = Bun.spawnSync(
    ["git", "worktree", "add", "--detach", checkout, "HEAD"],
    { cwd: root, stdout: "inherit", stderr: "inherit" },
  );
  if (added.exitCode !== 0) {
    cleanupCheck();
    process.exit(1);
  }

  rmSync(join(checkout, "src/content"), { recursive: true, force: true });
  cpSync(join(prepared.worktree, "src/content"), join(checkout, "src/content"), {
    recursive: true,
  });
  const modules = join(checkout, "node_modules");
  if (!existsSync(modules)) {
    symlinkSync(join(root, "node_modules"), modules, "dir");
  }

  const run = (command: string[]) => {
    console.log(`$ ${command.join(" ")}`);
    const result = Bun.spawnSync(command, {
      cwd: checkout,
      stdout: "inherit",
      stderr: "inherit",
    });
    return result.exitCode === 0;
  };

  const checked = run(["bunx", "astro", "check"]);
  const built = checked && run(["bun", "run", "build"]);
  cleanupCheck();

  if (checked && built) {
    console.log("Content check passed.");
  } else {
    console.error("Content check failed.");
    process.exit(1);
  }
};

if (subcommand === "sync") {
  syncContent();
} else if (subcommand === "check") {
  checkContent();
} else if (subcommand === "edit") {
  await edit();
} else {
  console.error("usage: content <edit|sync|check> [path] [-m message] [--push]");
  process.exit(1);
}
