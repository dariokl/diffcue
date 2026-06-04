#!/usr/bin/env node

import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { collectGitDiff, GitDiffError } from "./git.js";
import type { GitDiffInput } from "./types.js";

const helpText = `diffcue

Turn a git diff into review cues for humans.

Usage:
  diffcue [range]

Examples:
  diffcue
  diffcue main...HEAD

Collects changed file paths and unified git diff input.
`;

type CliIo = {
  stdout(message: string): void;
  stderr(message: string): void;
};

type GitDiffCollector = (range?: string) => Promise<GitDiffInput>;

const consoleIo: CliIo = {
  stdout(message) {
    console.log(message);
  },
  stderr(message) {
    console.error(message);
  }
};

const renderGitDiffSummary = (input: GitDiffInput): string => {
  const diffLineCount = input.unifiedDiff.length === 0 ? 0 : input.unifiedDiff.split(/\r?\n/).length;
  const lines = [
    "# diffcue",
    "",
    "Git diff input collected.",
    "",
    `Range: ${input.range ?? "working tree"}`,
    `Changed files: ${input.changedPaths.length}`,
    `Unified diff lines: ${diffLineCount}`
  ];

  if (input.changedPaths.length > 0) {
    lines.push("", "## Changed files", "", ...input.changedPaths.map((path) => `- ${path}`));
  }

  return lines.join("\n");
};

export const run = async (
  argv: string[],
  io: CliIo = consoleIo,
  collectDiff: GitDiffCollector = collectGitDiff
): Promise<number> => {
  if (argv.includes("--help") || argv.includes("-h")) {
    io.stdout(helpText.trimEnd());
    return 0;
  }

  if (argv.length > 1) {
    io.stderr("diffcue accepts at most one git range argument. Run diffcue --help for usage.");
    return 1;
  }

  if (argv[0]?.startsWith("-")) {
    io.stderr(`Unknown option: ${argv[0]}. Run diffcue --help for usage.`);
    return 1;
  }

  try {
    const input = await collectDiff(argv[0]);
    io.stdout(renderGitDiffSummary(input));
    return 0;
  } catch (error: unknown) {
    if (error instanceof GitDiffError) {
      io.stderr(error.message);
      return 1;
    }

    io.stderr("diffcue failed unexpectedly.");
    return 1;
  }
};

const isCliEntrypoint = (moduleUrl: string, argvPath: string | undefined): boolean => {
  if (!argvPath) {
    return false;
  }

  try {
    return realpathSync(fileURLToPath(moduleUrl)) === realpathSync(argvPath);
  } catch {
    return false;
  }
};

if (isCliEntrypoint(import.meta.url, process.argv[1])) {
  run(process.argv.slice(2))
    .then((code) => {
      process.exitCode = code;
    })
    .catch(() => {
      console.error("diffcue failed unexpectedly.");
      process.exitCode = 1;
    });
}
