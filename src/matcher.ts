import type { ChecklistResult, DiffInfo, MatchedRule, Rule } from "./types.js";

const escapeRegex = (value: string): string => value.replace(/[|\\{}()[\]^$+?.]/g, "\\$&");

const globToRegex = (glob: string): RegExp => {
  let source = "";

  for (let index = 0; index < glob.length; index += 1) {
    const character = glob[index];
    const nextCharacter = glob[index + 1];

    if (character === "*" && nextCharacter === "*") {
      source += ".*";
      index += 1;
      continue;
    }

    if (character === "*") {
      source += "[^/]*";
      continue;
    }

    source += escapeRegex(character);
  }

  return new RegExp(`^${source}$`, "i");
};

const pathMatches = (path: string, pattern: string): boolean => {
  if (globToRegex(pattern).test(path)) {
    return true;
  }

  return pattern.startsWith("**/") && globToRegex(pattern.slice(3)).test(path);
};

const ruleMatchesPath = (diff: DiffInfo, rule: Rule): string[] =>
  diff.files
    .filter((file) => rule.paths.some((pattern) => pathMatches(file.path, pattern)))
    .map((file) => file.path);

const ruleMatchesTerm = (diff: DiffInfo, rule: Rule): string[] => {
  const terms = rule.terms.map((term) => term.toLowerCase());

  return diff.files
    .filter((file) => {
      const changedLines = [...file.addedLines, ...file.removedLines].map((line) => line.toLowerCase());
      return changedLines.some((line) => terms.some((term) => line.includes(term)));
    })
    .map((file) => file.path);
};

const unique = <Value>(values: Value[]): Value[] => [...new Set(values)];

const buildWarnings = (diff: DiffInfo): string[] => {
  const warnings: string[] = [];

  if (diff.files.length >= 10) {
    warnings.push("This PR changes many files. Consider whether it should be split.");
  }

  if (diff.totalAdditions + diff.totalDeletions >= 500) {
    warnings.push("This PR is large. Make sure the review has a clear test plan.");
  }

  return warnings;
};

export const buildChecklist = (diff: DiffInfo, rules: Rule[]): ChecklistResult => {
  const matchedRules: MatchedRule[] = [];

  for (const rule of rules) {
    const pathMatchesForRule = ruleMatchesPath(diff, rule);
    const termMatchesForRule = ruleMatchesTerm(diff, rule);
    const matchedBy: Array<"path" | "term"> = [];

    if (pathMatchesForRule.length > 0) {
      matchedBy.push("path");
    }

    if (termMatchesForRule.length > 0) {
      matchedBy.push("term");
    }

    if (matchedBy.length > 0) {
      matchedRules.push({
        rule: {
          ...rule,
          checklist: unique(rule.checklist)
        },
        matchedBy,
        matchedFiles: unique([...pathMatchesForRule, ...termMatchesForRule]).sort()
      });
    }
  }

  return {
    matchedRules,
    diff,
    warnings: buildWarnings(diff)
  };
};
