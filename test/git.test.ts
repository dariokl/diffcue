import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { collectGitDiff } from "../src/git.js";

const runGit = (cwd: string, args: string[]): string =>
  execFileSync("git", args, {
    cwd,
    encoding: "utf8"
  });

const writeRepoFile = (repoPath: string, relativePath: string, content: string): void => {
  const filePath = join(repoPath, relativePath);
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, content);
};

const createRepo = (): string => {
  const repoPath = mkdtempSync(join(tmpdir(), "diffcue-"));
  runGit(repoPath, ["-c", "init.defaultBranch=main", "init"]);
  runGit(repoPath, ["config", "user.email", "test@example.com"]);
  runGit(repoPath, ["config", "user.name", "diffcue test"]);
  return repoPath;
};

const commitAll = (repoPath: string, message: string): void => {
  runGit(repoPath, ["add", "."]);
  runGit(repoPath, ["commit", "-m", message]);
};

describe("collectGitDiff", () => {
  it("collects workspace paths from unstaged, staged, and untracked changes", async () => {
    const repoPath = createRepo();
    writeRepoFile(repoPath, "src/index.ts", "const value = 1;\n");
    writeRepoFile(repoPath, "src/staged.ts", "const staged = 1;\n");
    commitAll(repoPath, "initial");
    writeRepoFile(repoPath, "src/index.ts", "const value = 2;\n");
    writeRepoFile(repoPath, "src/staged.ts", "const staged = 2;\n");
    writeRepoFile(repoPath, "src/new.ts", "const fresh = true;\n");
    runGit(repoPath, ["add", "src/staged.ts"]);

    const input = await collectGitDiff(undefined, repoPath);

    expect(input.range).toBeUndefined();
    expect(input.changedPaths).toEqual(["src/index.ts", "src/staged.ts", "src/new.ts"]);
    expect(input.unifiedDiff).toContain("diff --git a/src/index.ts b/src/index.ts");
    expect(input.unifiedDiff).toContain("+const value = 2;");
    expect(input.unifiedDiff).toContain("diff --git a/src/staged.ts b/src/staged.ts");
    expect(input.unifiedDiff).toContain("+const staged = 2;");
  });

  it("collects changed paths and unified diff for a git range", async () => {
    const repoPath = createRepo();
    writeRepoFile(repoPath, "src/index.ts", "const value = 1;\n");
    commitAll(repoPath, "initial");
    writeRepoFile(repoPath, "src/index.ts", "const value = 2;\n");
    commitAll(repoPath, "update value");
    writeRepoFile(repoPath, "src/untracked.ts", "const local = true;\n");

    const input = await collectGitDiff("HEAD~1...HEAD", repoPath);

    expect(input.range).toBe("HEAD~1...HEAD");
    expect(input.changedPaths).toEqual(["src/index.ts"]);
    expect(input.unifiedDiff).toContain("diff --git a/src/index.ts b/src/index.ts");
    expect(input.unifiedDiff).toContain("+const value = 2;");
  });

  it("returns a friendly error outside a git repository", async () => {
    const directoryPath = mkdtempSync(join(tmpdir(), "diffcue-nonrepo-"));

    await expect(collectGitDiff(undefined, directoryPath)).rejects.toThrow(
      "diffcue must be run inside a git repository."
    );
  });
});
