import { describe, expect, it } from "vitest";
import { renderMarkdown } from "../src/renderer";
import type { ChecklistResult } from "../src/types";

describe("renderMarkdown", () => {
  it("renders matched rules as a Markdown checklist", () => {
    const markdown = renderMarkdown({
      warnings: [],
      diff: {
        files: [],
        totalAdditions: 0,
        totalDeletions: 0
      },
      matchedRules: [
        {
          rule: {
            id: "auth",
            title: "Auth / sessions",
            paths: [],
            terms: [],
            checklist: ["Test valid login still works"]
          },
          matchedBy: ["path"],
          matchedFiles: ["src/session.ts"]
        }
      ]
    });

    expect(markdown).toContain("# PR Review Checklist");
    expect(markdown).toContain("## Changed areas detected");
    expect(markdown).toContain("- Auth / sessions");
    expect(markdown).toContain("- [ ] Test valid login still works");
    expect(markdown).toContain("- `src/session.ts`");
  });

  it("renders a fallback checklist when no rules match", () => {
    const result: ChecklistResult = {
      warnings: [],
      diff: {
        files: [],
        totalAdditions: 0,
        totalDeletions: 0
      },
      matchedRules: []
    };

    expect(renderMarkdown(result)).toContain("- [ ] Review the changed files for correctness, tests, and edge cases.");
  });
});
