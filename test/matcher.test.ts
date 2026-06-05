import { describe, expect, it } from "vitest";
import { buildChecklist } from "../src/matcher.js";
import type { DiffInfo, Rule } from "../src/types.js";

const rules: Rule[] = [
  {
    id: "auth",
    title: "Auth",
    paths: ["**/*session*"],
    terms: ["token"],
    checklist: ["Check auth"]
  }
];

const createDiff = (files: DiffInfo["files"]): DiffInfo => ({
  files,
  totalAdditions: files.reduce((total, file) => total + file.additions, 0),
  totalDeletions: files.reduce((total, file) => total + file.deletions, 0)
});

describe("buildChecklist", () => {
  it("matches rules by path and changed-line terms", () => {
    const result = buildChecklist(
      createDiff([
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
      ]),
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

  it("matches rules by path only", () => {
    const result = buildChecklist(
      createDiff([
        {
          path: "src/session-store.ts",
          addedLines: ["const value = 1;"],
          removedLines: [],
          additions: 1,
          deletions: 0
        }
      ]),
      rules
    );

    expect(result.matchedRules).toEqual([
      {
        rule: rules[0],
        matchedBy: ["path"],
        matchedFiles: ["src/session-store.ts"]
      }
    ]);
  });

  it("matches rules by term only", () => {
    const result = buildChecklist(
      createDiff([
        {
          path: "src/other.ts",
          addedLines: ["const token = value;"],
          removedLines: [],
          additions: 1,
          deletions: 0
        }
      ]),
      rules
    );

    expect(result.matchedRules).toEqual([
      {
        rule: rules[0],
        matchedBy: ["term"],
        matchedFiles: ["src/other.ts"]
      }
    ]);
  });

  it("matches terms case-insensitively in added and removed lines", () => {
    const result = buildChecklist(
      createDiff([
        {
          path: "src/added.ts",
          addedLines: ["const value = TOKEN;"],
          removedLines: [],
          additions: 1,
          deletions: 0
        },
        {
          path: "src/removed.ts",
          addedLines: [],
          removedLines: ["const value = Token;"],
          additions: 0,
          deletions: 1
        }
      ]),
      rules
    );

    expect(result.matchedRules).toEqual([
      {
        rule: rules[0],
        matchedBy: ["term"],
        matchedFiles: ["src/added.ts", "src/removed.ts"]
      }
    ]);
  });

  it("deduplicates files and checklist items when a rule matches more than once", () => {
    const duplicatedRule: Rule = {
      id: "auth",
      title: "Auth",
      paths: ["**/*session*", "src/session.ts"],
      terms: ["token"],
      checklist: ["Check auth", "Check auth", "Check logout"]
    };

    const result = buildChecklist(
      createDiff([
        {
          path: "src/session.ts",
          addedLines: ["const token = value;"],
          removedLines: [],
          additions: 1,
          deletions: 0
        }
      ]),
      [duplicatedRule]
    );

    expect(result.matchedRules).toEqual([
      {
        rule: {
          ...duplicatedRule,
          checklist: ["Check auth", "Check logout"]
        },
        matchedBy: ["path", "term"],
        matchedFiles: ["src/session.ts"]
      }
    ]);
  });

  it("keeps rule output order deterministic", () => {
    const secondRule: Rule = {
      id: "billing",
      title: "Billing",
      paths: ["**/*billing*"],
      terms: ["invoice"],
      checklist: ["Check billing"]
    };

    const result = buildChecklist(
      createDiff([
        {
          path: "src/billing.ts",
          addedLines: ["const token = invoice.id;"],
          removedLines: [],
          additions: 1,
          deletions: 0
        }
      ]),
      [rules[0], secondRule]
    );

    expect(result.matchedRules.map((matchedRule) => matchedRule.rule.id)).toEqual(["auth", "billing"]);
  });

  it("returns no matches when paths and terms do not match", () => {
    const result = buildChecklist(
      createDiff([
        {
          path: "src/other.ts",
          addedLines: ["const value = 1;"],
          removedLines: [],
          additions: 1,
          deletions: 0
        }
      ]),
      rules
    );

    expect(result.matchedRules).toEqual([]);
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
