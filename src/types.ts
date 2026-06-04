export type GitDiffInput = {
  range?: string;
  changedPaths: string[];
  unifiedDiff: string;
};

export type ChangedFile = {
  path: string;
  addedLines: string[];
  removedLines: string[];
  additions: number;
  deletions: number;
};

export type DiffInfo = {
  files: ChangedFile[];
  totalAdditions: number;
  totalDeletions: number;
};

export type Rule = {
  id: string;
  title: string;
  paths: string[];
  terms: string[];
  checklist: string[];
};

export type DiffcueConfig = {
  rules: Rule[];
};

export type MatchedRule = {
  rule: Rule;
  matchedBy: Array<"path" | "term">;
  matchedFiles: string[];
};

export type ChecklistResult = {
  matchedRules: MatchedRule[];
  diff: DiffInfo;
  warnings: string[];
};
