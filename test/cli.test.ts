import { describe, expect, it } from "vitest";
import { GitDiffError } from "../src/git";
import { run } from "../src/index";
import type { GitDiffInput } from "../src/types";

type CollectCall = {
  range?: string;
};

const emptyInput = (range?: string): GitDiffInput => ({
  range,
  changedPaths: [],
  unifiedDiff: ""
});

const runCli = async (
  args: string[],
  collectDiff = async (range?: string): Promise<GitDiffInput> => emptyInput(range)
) => {
  const stdout: string[] = [];
  const stderr: string[] = [];
  const code = await run(
    args,
    {
      stdout(message) {
        stdout.push(message);
      },
      stderr(message) {
        stderr.push(message);
      }
    },
    collectDiff
  );

  return {
    code,
    stdout: stdout.join("\n"),
    stderr: stderr.join("\n")
  };
};

describe("cli", () => {
  it("prints help", async () => {
    const { code, stdout, stderr } = await runCli(["--help"]);

    expect(code).toBe(0);
    expect(stderr).toBe("");
    expect(stdout).toMatch(/Usage:/);
    expect(stdout).toMatch(/diffcue \[range\]/);
  });

  it("rejects too many range arguments", async () => {
    const { code, stdout, stderr } = await runCli(["main...HEAD", "extra"]);

    expect(code).toBe(1);
    expect(stdout).toBe("");
    expect(stderr).toMatch(/at most one git range argument/);
  });

  it("rejects unknown options", async () => {
    const { code, stdout, stderr } = await runCli(["--output"]);

    expect(code).toBe(1);
    expect(stdout).toBe("");
    expect(stderr).toMatch(/Unknown option: --output/);
  });

  it("collects working tree diff input when no range is passed", async () => {
    const calls: CollectCall[] = [];
    const { code, stdout, stderr } = await runCli([], async (range) => {
      calls.push({ range });
      return {
        range,
        changedPaths: ["src/index.ts"],
        unifiedDiff: "diff --git a/src/index.ts b/src/index.ts\n+change"
      };
    });

    expect(code).toBe(0);
    expect(stderr).toBe("");
    expect(calls).toEqual([{ range: undefined }]);
    expect(stdout).toContain("Range: working tree");
    expect(stdout).toContain("Changed files: 1");
    expect(stdout).toContain("- src/index.ts");
  });

  it("passes a single range to git diff collection", async () => {
    const calls: CollectCall[] = [];
    const { code, stdout, stderr } = await runCli(["main...HEAD"], async (range) => {
      calls.push({ range });
      return emptyInput(range);
    });

    expect(code).toBe(0);
    expect(stderr).toBe("");
    expect(calls).toEqual([{ range: "main...HEAD" }]);
    expect(stdout).toContain("Range: main...HEAD");
  });

  it("prints git collection failures to stderr", async () => {
    const { code, stdout, stderr } = await runCli([], async () => {
      throw new GitDiffError("diffcue must be run inside a git repository.");
    });

    expect(code).toBe(1);
    expect(stdout).toBe("");
    expect(stderr).toBe("diffcue must be run inside a git repository.");
  });
});
