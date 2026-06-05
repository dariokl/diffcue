import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ConfigError } from "../src/config.js";
import { GitDiffError } from "../src/git.js";
import { run } from "../src/index.js";
import { defaultRules } from "../src/rules.js";
import type { DiffcueConfig, GitDiffInput } from "../src/types.js";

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
  collectDiff = async (range?: string): Promise<GitDiffInput> => emptyInput(range),
  loadConfig = async (): Promise<DiffcueConfig> => ({ rules: defaultRules }),
  writeOutput = async (): Promise<void> => undefined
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
    collectDiff,
    loadConfig,
    writeOutput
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
    expect(stdout).toMatch(/diffcue \[range\] \[--output <file>\]/);
    expect(stdout).toMatch(/--version/);
    expect(stdout).toMatch(/--output <file>/);
  });

  it("prints version", async () => {
    const { code, stdout, stderr } = await runCli(["--version"]);

    expect(code).toBe(0);
    expect(stderr).toBe("");
    expect(stdout).toBe("0.1.0");
  });

  it("rejects too many range arguments", async () => {
    const { code, stdout, stderr } = await runCli(["main...HEAD", "extra"]);

    expect(code).toBe(1);
    expect(stdout).toBe("");
    expect(stderr).toMatch(/at most one git range argument/);
  });

  it("rejects missing output file paths", async () => {
    const { code, stdout, stderr } = await runCli(["--output"]);

    expect(code).toBe(1);
    expect(stdout).toBe("");
    expect(stderr).toBe("--output requires a file path.");
  });

  it("rejects duplicate output options", async () => {
    const { code, stdout, stderr } = await runCli(["--output", "one.md", "--output", "two.md"]);

    expect(code).toBe(1);
    expect(stdout).toBe("");
    expect(stderr).toBe("--output can only be provided once.");
  });

  it("rejects unknown options", async () => {
    const { code, stdout, stderr } = await runCli(["--format", "json"]);

    expect(code).toBe(1);
    expect(stdout).toBe("");
    expect(stderr).toMatch(/Unknown option: --format/);
  });

  it("collects working tree diff input when no range is passed", async () => {
    const calls: CollectCall[] = [];
    const { code, stdout, stderr } = await runCli([], async (range) => {
      calls.push({ range });
      return {
        range,
        changedPaths: ["src/session.ts"],
        unifiedDiff: [
          "diff --git a/src/session.ts b/src/session.ts",
          "--- a/src/session.ts",
          "+++ b/src/session.ts",
          "@@ -1 +1 @@",
          "-const token = oldToken;",
          "+const token = newToken;"
        ].join("\n")
      };
    });

    expect(code).toBe(0);
    expect(stderr).toBe("");
    expect(calls).toEqual([{ range: undefined }]);
    expect(stdout).toContain("# PR Review Checklist");
    expect(stdout).toContain("- Auth / sessions");
    expect(stdout).toContain("- [ ] Test valid login still works");
    expect(stdout).toContain("- `src/session.ts`");
  });

  it("uses project config rules when present", async () => {
    const { code, stdout, stderr } = await runCli(
      [],
      async (range) => ({
        range,
        changedPaths: ["src/billing.ts"],
        unifiedDiff: [
          "diff --git a/src/billing.ts b/src/billing.ts",
          "--- a/src/billing.ts",
          "+++ b/src/billing.ts",
          "@@ -1 +1 @@",
          "-const value = oldValue;",
          "+const value = newValue;"
        ].join("\n")
      }),
      async () => ({
        rules: [
          {
            id: "custom_billing",
            title: "Custom billing",
            paths: ["src/billing.ts"],
            terms: [],
            checklist: ["Check the billing path"]
          }
        ]
      })
    );

    expect(code).toBe(0);
    expect(stderr).toBe("");
    expect(stdout).toContain("- Custom billing");
    expect(stdout).toContain("- [ ] Check the billing path");
    expect(stdout).not.toContain("- Payments / billing");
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
    expect(stdout).toContain("# PR Review Checklist");
  });

  it("writes checklist output to a file when --output is provided", async () => {
    const directoryPath = mkdtempSync(join(tmpdir(), "diffcue-output-"));
    const outputPath = join(directoryPath, "checklist.md");
    const calls: CollectCall[] = [];
    const stdout: string[] = [];
    const stderr: string[] = [];
    const code = await run(
      ["main...HEAD", "--output", outputPath],
      {
        stdout(message) {
          stdout.push(message);
        },
        stderr(message) {
          stderr.push(message);
        }
      },
      async (range) => {
        calls.push({ range });
        return {
          range,
          changedPaths: ["src/session.ts"],
          unifiedDiff: [
            "diff --git a/src/session.ts b/src/session.ts",
            "--- a/src/session.ts",
            "+++ b/src/session.ts",
            "@@ -1 +1 @@",
            "-const token = oldToken;",
            "+const token = newToken;"
          ].join("\n")
        };
      },
      async () => ({ rules: defaultRules })
    );

    expect(code).toBe(0);
    expect(stdout).toEqual([]);
    expect(stderr).toEqual([]);
    expect(calls).toEqual([{ range: "main...HEAD" }]);
    expect(readFileSync(outputPath, "utf8")).toContain("# PR Review Checklist");
    expect(readFileSync(outputPath, "utf8")).toContain("- Auth / sessions");
  });

  it("prints output write failures to stderr", async () => {
    const { code, stdout, stderr } = await runCli(
      ["--output", "checklist.md"],
      async () => emptyInput(),
      async () => ({ rules: defaultRules }),
      async () => {
        throw new Error("permission denied");
      }
    );

    expect(code).toBe(1);
    expect(stdout).toBe("");
    expect(stderr).toBe("Could not write output file: permission denied");
  });

  it("prints git collection failures to stderr", async () => {
    const { code, stdout, stderr } = await runCli([], async () => {
      throw new GitDiffError("diffcue must be run inside a git repository.");
    });

    expect(code).toBe(1);
    expect(stdout).toBe("");
    expect(stderr).toBe("diffcue must be run inside a git repository.");
  });

  it("prints config failures to stderr", async () => {
    const { code, stdout, stderr } = await runCli(
      [],
      async () => emptyInput(),
      async () => {
        throw new ConfigError("rules[0].paths must be an array of strings.");
      }
    );

    expect(code).toBe(1);
    expect(stdout).toBe("");
    expect(stderr).toBe("rules[0].paths must be an array of strings.");
  });
});
