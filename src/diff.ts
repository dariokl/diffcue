import type { ChangedFile, DiffInfo, GitDiffInput } from "./types.js";

const createChangedFile = (path: string): ChangedFile => ({
  path,
  addedLines: [],
  removedLines: [],
  additions: 0,
  deletions: 0,
});

const parseDiffHeaderPath = (line: string): string | undefined => {
  const match = /^diff --git a\/(.+) b\/(.+)$/.exec(line);
  return match?.[2];
};

export const parseDiffInput = (input: GitDiffInput): DiffInfo => {
  const filesByPath = new Map<string, ChangedFile>();
  let currentFile: ChangedFile | undefined;

  for (const path of input.changedPaths) {
    filesByPath.set(path, createChangedFile(path));
  }

  for (const line of input.unifiedDiff.split(/\r?\n/)) {
    const headerPath = parseDiffHeaderPath(line);

    if (headerPath) {
      currentFile =
        filesByPath.get(headerPath) ?? createChangedFile(headerPath);
      filesByPath.set(headerPath, currentFile);
      continue;
    }

    if (!currentFile || line.startsWith("+++") || line.startsWith("---")) {
      continue;
    }

    if (line.startsWith("+")) {
      currentFile.addedLines.push(line.slice(1));
      currentFile.additions += 1;
      continue;
    }

    if (line.startsWith("-")) {
      currentFile.removedLines.push(line.slice(1));
      currentFile.deletions += 1;
    }
  }

  const files = [...filesByPath.values()];

  return {
    files,
    totalAdditions: files.reduce((total, file) => total + file.additions, 0),
    totalDeletions: files.reduce((total, file) => total + file.deletions, 0),
  };
};
