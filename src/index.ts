#!/usr/bin/env node

import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { ConfigError, loadConfig } from "./config.js";
import { parseDiffInput } from "./diff.js";
import { collectGitDiff, GitDiffError } from "./git.js";
import { buildChecklist } from "./matcher.js";
import { renderMarkdown } from "./renderer.js";
import type { DiffcueConfig, GitDiffInput } from "./types.js";

const helpText = `diffcue

Turn a git diff into review cues for humans.

Usage:
  diffcue [range]

Examples:
  diffcue
  diffcue main...HEAD

Prints a Markdown checklist for human PR reviewers.
`;

type CliIo = {
  stdout(message: string): void;
  stderr(message: string): void;
};

type GitDiffCollector = (range?: string) => Promise<GitDiffInput>;
type ConfigLoader = () => Promise<DiffcueConfig>;

const consoleIo: CliIo = {
  stdout(message) {
    console.log(message);
  },
  stderr(message) {
    console.error(message);
  }
};

export const run = async (
  argv: string[],
  io: CliIo = consoleIo,
  collectDiff: GitDiffCollector = collectGitDiff,
  loadProjectConfig: ConfigLoader = loadConfig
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
    const config = await loadProjectConfig();
    const input = await collectDiff(argv[0]);
    const diff = parseDiffInput(input);
    const result = buildChecklist(diff, config.rules);
    io.stdout(renderMarkdown(result));
    return 0;
  } catch (error: unknown) {
    if (error instanceof GitDiffError) {
      io.stderr(error.message);
      return 1;
    }

    if (error instanceof ConfigError) {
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
