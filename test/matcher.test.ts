import { describe, expect, it } from "vitest";
import { buildChecklist } from "../src/matcher";
import type { DiffInfo, Rule } from "../src/types";

const rules: Rule[] = [
  {
    id: "auth",
    title: "Auth",
    paths: ["**/*session*"],
    terms: ["token"],
    checklist: ["Check auth"]
  }
];

describe("buildChecklist", () => {
  it("matches rules by path and changed-line terms", () => {
    const result = buildChecklist(
      {
        files: [
          {
            path: "session.ts",
            addedLines: ["const value = 1;"],
            removedLines: [],
            additions: 1,
            deletions: 0
          },
          {
            path: "src/other.ts",
            addedLines: ["const token = value;"],
            removedLines: [],
            additions: 1,
            deletions: 0
          }
        ],
        totalAdditions: 2,
        totalDeletions: 0
      },
      rules
    );

    expect(result.matchedRules).toEqual([
      {
        rule: rules[0],
        matchedBy: ["path", "term"],
        matchedFiles: ["session.ts", "src/other.ts"]
      }
    ]);
  });

  it("adds warnings for large diffs", () => {
    const files: DiffInfo["files"] = Array.from({ length: 10 }, (_, index) => ({
      path: `src/file-${index}.ts`,
      addedLines: [],
      removedLines: [],
      additions: 50,
      deletions: 0
    }));

    const result = buildChecklist(
      {
        files,
        totalAdditions: 500,
        totalDeletions: 0
      },
      []
    );

    expect(result.warnings).toEqual([
      "This PR changes many files. Consider whether it should be split.",
      "This PR is large. Make sure the review has a clear test plan."
    ]);
  });
});
