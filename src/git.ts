import { execa, ExecaError } from "execa";
import type { GitDiffInput } from "./types.js";

export class GitDiffError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GitDiffError";
  }
}

const formatGitError = (error: ExecaError): string => {
  const detail =
    typeof error.stderr === "string" && error.stderr.trim().length > 0 ? error.stderr.trim() : error.message;

  if (detail.toLowerCase().includes("not a git repository")) {
    return "diffcue must be run inside a git repository.";
  }

  return `git diff failed: ${detail}`;
};

const runGit = async (args: string[], cwd = process.cwd()): Promise<string> => {
  try {
    const { stdout } = await execa("git", args, {
      cwd,
      maxBuffer: 20 * 1024 * 1024
    });

    return stdout;
  } catch (error: unknown) {
    if (error instanceof ExecaError) {
      throw new GitDiffError(formatGitError(error));
    }

    throw new GitDiffError("git diff failed unexpectedly.");
  }
};

const parseChangedPaths = (stdout: string): string[] =>
  stdout
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

const uniquePaths = (paths: string[]): string[] => [...new Set(paths)];

const collectRangeDiff = async (range: string, cwd: string): Promise<GitDiffInput> => {
  const changedPathsOutput = await runGit(["diff", "--name-only", range], cwd);
  const unifiedDiff = await runGit(["diff", "--unified=0", range], cwd);

  return {
    range,
    changedPaths: parseChangedPaths(changedPathsOutput),
    unifiedDiff
  };
};

const collectWorkspaceDiff = async (cwd: string): Promise<GitDiffInput> => {
  const unstagedPathsOutput = await runGit(["diff", "--name-only"], cwd);
  const stagedPathsOutput = await runGit(["diff", "--cached", "--name-only"], cwd);
  const untrackedPathsOutput = await runGit(["ls-files", "--others", "--exclude-standard"], cwd);
  const unstagedDiff = await runGit(["diff", "--unified=0"], cwd);
  const stagedDiff = await runGit(["diff", "--cached", "--unified=0"], cwd);

  const changedPaths = uniquePaths([
    ...parseChangedPaths(unstagedPathsOutput),
    ...parseChangedPaths(stagedPathsOutput),
    ...parseChangedPaths(untrackedPathsOutput)
  ]);

  return {
    changedPaths,
    unifiedDiff: [unstagedDiff, stagedDiff].filter((diff) => diff.length > 0).join("\n")
  };
};

export const collectGitDiff = async (range?: string, cwd = process.cwd()): Promise<GitDiffInput> => {
  if (range) {
    return collectRangeDiff(range, cwd);
  }

  return collectWorkspaceDiff(cwd);
};
