import { describe, expect, it } from "vitest";
import { parseDiffInput } from "../src/diff.js";

describe("parseDiffInput", () => {
  it("parses changed files, added lines, and removed lines", () => {
    const diff = parseDiffInput({
      changedPaths: ["src/session.ts"],
      unifiedDiff: [
        "diff --git a/src/session.ts b/src/session.ts",
        "--- a/src/session.ts",
        "+++ b/src/session.ts",
        "@@ -1 +1 @@",
        "-const token = oldToken;",
        "+const token = newToken;"
      ].join("\n")
    });

    expect(diff.files).toEqual([
      {
        path: "src/session.ts",
        addedLines: ["const token = newToken;"],
        removedLines: ["const token = oldToken;"],
        additions: 1,
        deletions: 1
      }
    ]);
    expect(diff.totalAdditions).toBe(1);
    expect(diff.totalDeletions).toBe(1);
  });

  it("keeps changed paths that have no unified diff lines", () => {
    const diff = parseDiffInput({
      changedPaths: ["src/new.ts"],
      unifiedDiff: ""
    });

    expect(diff.files).toEqual([
      {
        path: "src/new.ts",
        addedLines: [],
        removedLines: [],
        additions: 0,
        deletions: 0
      }
    ]);
  });
});
