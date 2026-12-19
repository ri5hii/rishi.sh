// CLI wrapper for the content git helpers: prints one JSON envelope per call,
// plus human help for the command surface.

import {
  cleanup,
  commit,
  diffstat,
  init,
  preflight,
  prepare,
  publish,
  status,
  sync,
} from "./lib/contentGit";

type HelpEntry = {
  usage: string;
  description: string;
  flags?: string[];
  example: string;
};

const HELP: Record<string, HelpEntry> = {
  preflight: {
    usage: "content:git preflight",
    description: "Report branch and worktree availability.",
    example: "bun run content:git preflight",
  },
  prepare: {
    usage: "content:git prepare",
    description:
      "Attach the content worktree; returns needsInit when no content branch exists.",
    example: "bun run content:git prepare",
  },
  init: {
    usage: "content:git init",
    description: "Seed an orphan content branch from src/content.",
    example: "bun run content:git init",
  },
  sync: {
    usage: "content:git sync",
    description: "Fast-forward the content worktree from origin/content.",
    example: "bun run content:git sync",
  },
  status: {
    usage: "content:git status",
    description: "List changed files in the content worktree.",
    example: "bun run content:git status",
  },
  diffstat: {
    usage: "content:git diffstat",
    description: "Summarize line changes and untracked files.",
    example: "bun run content:git diffstat",
  },
  commit: {
    usage: "content:git commit -m <message>",
    description: "Stage and commit everything in the content worktree.",
    example: 'bun run content:git commit -m "content: update about"',
  },
  publish: {
    usage: "content:git publish [--push]",
    description: "Report publish state; pushes only when --push is set.",
    flags: ["--push  Push to origin/content (default is a dry run)."],
    example: "bun run content:git publish --push",
  },
  cleanup: {
    usage: "content:git cleanup",
    description: "Remove the content worktree.",
    example: "bun run content:git cleanup",
  },
};

// Renders the command index or one command's detailed help.
const renderHelp = (name?: string): string => {
  if (!name) {
    const rows = Object.entries(HELP).map(
      ([command, entry]) => `  ${command.padEnd(10)} ${entry.description}`,
    );
    return [
      "usage: content:git <command> [options]",
      "",
      "commands:",
      ...rows,
      "",
      "help: content:git help <command>",
    ].join("\n");
  }

  const entry = HELP[name];
  if (!entry) {
    return `unknown command: ${name}\nrun "content:git help" for the command list`;
  }

  return [
    `command: ${name}`,
    `usage:   ${entry.usage}`,
    `about:   ${entry.description}`,
    ...(entry.flags?.length
      ? ["", "flags:", ...entry.flags.map((flag) => `  ${flag}`)]
      : []),
    "",
    "example:",
    `  ${entry.example}`,
  ].join("\n");
};

const [command, ...args] = process.argv.slice(2);
const has = (flag: string) => args.includes(flag);
const value = (flag: string) => {
  const index = args.indexOf(flag);
  return index >= 0 ? args[index + 1] : undefined;
};

if (command === "help" || has("--help") || has("-h")) {
  console.log(renderHelp(command === "help" ? args[0] : command));
  process.exit(0);
}

const print = (result: { ok: boolean }) => {
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) process.exitCode = 1;
};

switch (command) {
  case "preflight":
    print(preflight());
    break;
  case "prepare":
    print(prepare());
    break;
  case "init":
    print(init());
    break;
  case "sync":
    print(sync());
    break;
  case "status":
    print(status());
    break;
  case "diffstat":
    print(diffstat());
    break;
  case "commit": {
    const message = value("-m") ?? value("--message");
    if (!message) {
      console.error("commit requires -m <message>");
      process.exit(1);
    }
    print(commit(message));
    break;
  }
  case "publish":
    print(publish({ push: has("--push") }));
    break;
  case "cleanup":
    print(cleanup());
    break;
  default:
    if (!command) {
      console.log(renderHelp());
      break;
    }
    console.error(renderHelp(command));
    process.exit(1);
}
