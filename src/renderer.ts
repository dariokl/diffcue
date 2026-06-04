import type { ChecklistResult } from "./types.js";

const renderMatchedFiles = (files: string[]): string[] => [
  "Matched files:",
  "",
  ...files.map((file) => `- \`${file}\``)
];

const highestRiskFiles = (result: ChecklistResult): string[] => {
  const matchedFileCounts = new Map<string, number>();

  for (const matchedRule of result.matchedRules) {
    for (const file of matchedRule.matchedFiles) {
      matchedFileCounts.set(file, (matchedFileCounts.get(file) ?? 0) + 1);
    }
  }

  return [...matchedFileCounts.entries()]
    .sort((first, second) => second[1] - first[1] || first[0].localeCompare(second[0]))
    .slice(0, 5)
    .map(([file]) => file);
};

export const renderMarkdown = (result: ChecklistResult): string => {
  const lines = ["# PR Review Checklist", ""];

  if (result.warnings.length > 0) {
    lines.push("## Warnings", "", ...result.warnings.map((warning) => `- ${warning}`), "");
  }

  lines.push("## Changed areas detected", "");

  if (result.matchedRules.length === 0) {
    lines.push("- No changed areas matched built-in rules.");
  } else {
    lines.push(...result.matchedRules.map((matchedRule) => `- ${matchedRule.rule.title}`));
  }

  lines.push("", "## Checklist", "");

  if (result.matchedRules.length === 0) {
    lines.push("- [ ] Review the changed files for correctness, tests, and edge cases.");
  } else {
    for (const matchedRule of result.matchedRules) {
      lines.push(
        `### ${matchedRule.rule.title}`,
        "",
        ...matchedRule.rule.checklist.map((item) => `- [ ] ${item}`),
        "",
        ...renderMatchedFiles(matchedRule.matchedFiles),
        ""
      );
    }
  }

  const focusFiles = highestRiskFiles(result);

  if (focusFiles.length > 0) {
    lines.push("## Review focus", "", "Highest-risk files:", "", ...focusFiles.map((file) => `- \`${file}\``));
  }

  return lines.join("\n").trimEnd();
};
