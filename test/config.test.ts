import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ConfigError, loadConfig } from "../src/config.js";
import { defaultRules } from "../src/rules.js";

const createTempDir = (): string => mkdtempSync(join(tmpdir(), "diffcue-config-"));

const writeConfig = (directoryPath: string, content: string): void => {
  writeFileSync(join(directoryPath, ".diffcue.yml"), content);
};

describe("loadConfig", () => {
  it("falls back to built-in rules when .diffcue.yml is absent", async () => {
    const directoryPath = createTempDir();

    await expect(loadConfig(directoryPath)).resolves.toEqual({ rules: defaultRules });
  });

  it("loads rules from .diffcue.yml", async () => {
    const directoryPath = createTempDir();
    writeConfig(
      directoryPath,
      [
        "rules:",
        "  - id: custom_auth",
        "    title: Custom auth",
        "    paths:",
        "      - \"src/auth/**\"",
        "    terms:",
        "      - token",
        "    checklist:",
        "      - Check token handling"
      ].join("\n")
    );

    await expect(loadConfig(directoryPath)).resolves.toEqual({
      rules: [
        {
          id: "custom_auth",
          title: "Custom auth",
          paths: ["src/auth/**"],
          terms: ["token"],
          checklist: ["Check token handling"]
        }
      ]
    });
  });

  it("reports the invalid rule field", async () => {
    const directoryPath = createTempDir();
    writeConfig(
      directoryPath,
      [
        "rules:",
        "  - id: custom_auth",
        "    title: Custom auth",
        "    paths: src/auth/**",
        "    terms:",
        "      - token",
        "    checklist:",
        "      - Check token handling"
      ].join("\n")
    );

    await expect(loadConfig(directoryPath)).rejects.toThrow(ConfigError);
    await expect(loadConfig(directoryPath)).rejects.toThrow("rules[0].paths must be an array of strings.");
  });

  it("reports malformed YAML", async () => {
    const directoryPath = createTempDir();
    writeConfig(directoryPath, "rules:\n  - id: [");

    await expect(loadConfig(directoryPath)).rejects.toThrow(ConfigError);
    await expect(loadConfig(directoryPath)).rejects.toThrow("Could not parse .diffcue.yml");
  });
});
