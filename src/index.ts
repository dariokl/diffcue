#!/usr/bin/env node

import { readFileSync, realpathSync } from "node:fs";
import { writeFile } from "node:fs/promises";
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
  diffcue [range] [--output <file>]

Examples:
  diffcue
  diffcue main...HEAD
  diffcue main...HEAD --output checklist.md

Options:
  -h, --help           Show help.
  --version           Show version.
  --output <file>     Write the Markdown checklist to a file.

Prints a Markdown checklist for human PR reviewers.
`;

type CliIo = {
  stdout(message: string): void;
  stderr(message: string): void;
};

type GitDiffCollector = (range?: string) => Promise<GitDiffInput>;
type ConfigLoader = () => Promise<DiffcueConfig>;
type OutputWriter = (path: string, content: string) => Promise<void>;

type ParsedArgs = {
  range?: string;
  outputPath?: string;
};

class CliArgumentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CliArgumentError";
  }
}

class OutputWriteError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "OutputWriteError";
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const readPackageVersion = (): string => {
  try {
    const packageJson = JSON.parse(
      readFileSync(new URL("../package.json", import.meta.url), "utf8"),
    ) as unknown;
    return isRecord(packageJson) && typeof packageJson.version === "string"
      ? packageJson.version
      : "0.0.0";
  } catch {
    return "0.0.0";
  }
};

const consoleIo: CliIo = {
  stdout(message) {
    console.log(message);
  },
  stderr(message) {
    console.error(message);
  },
};

const writeOutputFile: OutputWriter = async (path, content) => {
  try {
    await writeFile(path, content);
  } catch (error: unknown) {
    const detail =
      error instanceof Error && error.message.trim().length > 0
        ? error.message
        : "write failed";
    throw new OutputWriteError(`Could not write output file: ${detail}`);
  }
};

const parseArgs = (argv: string[]): ParsedArgs => {
  let range: string | undefined;
  let outputPath: string | undefined;

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];

    if (arg === "--output") {
      const value = argv[index + 1];

      if (!value || value.startsWith("-")) {
        throw new CliArgumentError("--output requires a file path.");
      }

      if (outputPath) {
        throw new CliArgumentError("--output can only be provided once.");
      }

      outputPath = value;
      index += 1;
      continue;
    }

    if (arg.startsWith("-")) {
      throw new CliArgumentError(
        `Unknown option: ${arg}. Run diffcue --help for usage.`,
      );
    }

    if (range) {
      throw new CliArgumentError(
        "diffcue accepts at most one git range argument. Run diffcue --help for usage.",
      );
    }

    range = arg;
  }

  return { range, outputPath };
};

export const run = async (
  argv: string[],
  io: CliIo = consoleIo,
  collectDiff: GitDiffCollector = collectGitDiff,
  loadProjectConfig: ConfigLoader = loadConfig,
  writeOutput: OutputWriter = writeOutputFile,
): Promise<number> => {
  if (argv.includes("--help") || argv.includes("-h")) {
    io.stdout(helpText.trimEnd());
    return 0;
  }

  if (argv.includes("--version")) {
    io.stdout(readPackageVersion());
    return 0;
  }

  try {
    const args = parseArgs(argv);
    const config = await loadProjectConfig();
    const input = await collectDiff(args.range);
    const diff = parseDiffInput(input);
    const result = buildChecklist(diff, config.rules);
    const markdown = renderMarkdown(result);

    if (args.outputPath) {
      try {
        await writeOutput(args.outputPath, markdown);
      } catch (error: unknown) {
        if (error instanceof OutputWriteError) {
          throw error;
        }

        const detail =
          error instanceof Error && error.message.trim().length > 0
            ? error.message
            : "write failed";
        throw new OutputWriteError(`Could not write output file: ${detail}`);
      }
    } else {
      io.stdout(markdown);
    }

    return 0;
  } catch (error: unknown) {
    if (error instanceof GitDiffError) {
      io.stderr(error.message);
      return 1;
    }

    if (
      error instanceof CliArgumentError ||
      error instanceof OutputWriteError
    ) {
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

const isCliEntrypoint = (
  moduleUrl: string,
  argvPath: string | undefined,
): boolean => {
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
