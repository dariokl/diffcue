import { describe, expect, it } from "vitest";
import { run } from "../src/index";

const runCli = (args: string[]) => {
  const stdout: string[] = [];
  const stderr: string[] = [];
  const code = run(args, {
    stdout(message) {
      stdout.push(message);
    },
    stderr(message) {
      stderr.push(message);
    }
  });

  return {
    code,
    stdout: stdout.join("\n"),
    stderr: stderr.join("\n")
  };
};

describe("cli", () => {
  it("prints help", () => {
    const { code, stdout, stderr } = runCli(["--help"]);

    expect(code).toBe(0);
    expect(stderr).toBe("");
    expect(stdout).toMatch(/Usage:/);
    expect(stdout).toMatch(/diffcue \[range\]/);
  });

  it("rejects too many range arguments", () => {
    const { code, stdout, stderr } = runCli(["main...HEAD", "extra"]);

    expect(code).toBe(1);
    expect(stdout).toBe("");
    expect(stderr).toMatch(/at most one git range argument/);
  });

  it("rejects unknown options", () => {
    const { code, stdout, stderr } = runCli(["--output"]);

    expect(code).toBe(1);
    expect(stdout).toBe("");
    expect(stderr).toMatch(/Unknown option: --output/);
  });
});
