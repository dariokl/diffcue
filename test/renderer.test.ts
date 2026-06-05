import { describe, expect, it } from "vitest";
import { renderMarkdown } from "../src/renderer.js";
import type { ChecklistResult } from "../src/types.js";

const emptyDiff: ChecklistResult["diff"] = {
  files: [],
  totalAdditions: 0,
  totalDeletions: 0
};

describe("renderMarkdown", () => {
  it("renders matched rules as grouped Markdown checklist sections", () => {
    const markdown = renderMarkdown({
      warnings: [],
      diff: emptyDiff,
      matchedRules: [
        {
          rule: {
            id: "auth",
            title: "Auth / sessions",
            paths: [],
            terms: [],
            checklist: ["Test valid login still works", "Confirm tokens are not logged"]
          },
          matchedBy: ["path"],
          matchedFiles: ["src/session.ts"]
        },
        {
          rule: {
            id: "billing",
            title: "Payments / billing",
            paths: [],
            terms: [],
            checklist: ["Test successful payment flow"]
          },
          matchedBy: ["term"],
          matchedFiles: ["src/session.ts", "src/webhook.ts"]
        }
      ]
    });

    expect(markdown).toBe(
      [
        "# PR Review Checklist",
        "",
        "## Changed areas detected",
        "",
        "- Auth / sessions",
        "- Payments / billing",
        "",
        "## Checklist",
        "",
        "### Auth / sessions",
        "",
        "- [ ] Test valid login still works",
        "- [ ] Confirm tokens are not logged",
        "",
        "Matched files:",
        "",
        "- `src/session.ts`",
        "",
        "### Payments / billing",
        "",
        "- [ ] Test successful payment flow",
        "",
        "Matched files:",
        "",
        "- `src/session.ts`",
        "- `src/webhook.ts`",
        "",
        "## Review focus",
        "",
        "Focus files:",
        "",
        "- `src/session.ts`",
        "- `src/webhook.ts`"
      ].join("\n")
    );
  });

  it("renders warnings separately from matched cue sections", () => {
    const markdown = renderMarkdown({
      warnings: [
        "This PR changes many files. Consider whether it should be split.",
        "This PR is large. Make sure the review has a clear test plan."
      ],
      diff: emptyDiff,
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

    expect(markdown).toContain(
      [
        "## Warnings",
        "",
        "- This PR changes many files. Consider whether it should be split.",
        "- This PR is large. Make sure the review has a clear test plan.",
        "",
        "## Changed areas detected"
      ].join("\n")
    );
  });

  it("renders a useful fallback checklist when no rules match", () => {
    const result: ChecklistResult = {
      warnings: [],
      diff: {
        files: [
          {
            path: "src/other.ts",
            addedLines: [],
            removedLines: [],
            additions: 0,
            deletions: 0
          }
        ],
        totalAdditions: 0,
        totalDeletions: 0
      },
      matchedRules: []
    };

    expect(renderMarkdown(result)).toBe(
      [
        "# PR Review Checklist",
        "",
        "## Changed areas detected",
        "",
        "- No changed areas matched built-in rules.",
        "",
        "## Checklist",
        "",
        "- [ ] Review the changed files for correctness, tests, and edge cases."
      ].join("\n")
    );
  });

  it("renders useful output for an empty diff", () => {
    const result: ChecklistResult = {
      warnings: [],
      diff: emptyDiff,
      matchedRules: []
    };

    expect(renderMarkdown(result)).toBe(
      [
        "# PR Review Checklist",
        "",
        "## Changed areas detected",
        "",
        "- No changed areas matched built-in rules.",
        "",
        "## Checklist",
        "",
        "- [ ] Review the changed files for correctness, tests, and edge cases."
      ].join("\n")
    );
  });
});
