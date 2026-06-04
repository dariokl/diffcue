#!/usr/bin/env node

declare const process: {
  argv: string[];
  exitCode?: number;
};

const helpText = `diffcue

Turn a git diff into review cues for humans.

Usage:
  diffcue [range]

Examples:
  diffcue
  diffcue main...HEAD

Git diff processing will be implemented in the next phase.
`;

type CliIo = {
  stdout(message: string): void;
  stderr(message: string): void;
};

const consoleIo: CliIo = {
  stdout(message) {
    console.log(message);
  },
  stderr(message) {
    console.error(message);
  }
};

export const run = (argv: string[], io: CliIo = consoleIo): number => {
  if (argv.includes("--help") || argv.includes("-h")) {
    io.stdout(helpText.trimEnd());
    return 0;
  }

  if (argv.length > 1) {
    io.stderr("diffcue accepts at most one git range argument. Run diffcue --help for usage.");
    return 1;
  }

  if (argv[0]?.startsWith("-")) {
    io.stderr(`Unknown option: ${argv[0]}. Run diffcue --help for usage.`);
    return 1;
  }

  io.stdout("diffcue CLI skeleton is ready. Git diff processing comes next.");
  return 0;
};

if (process.argv[1] && import.meta.url === `file://${process.argv[1]}`) {
  process.exitCode = run(process.argv.slice(2));
}
