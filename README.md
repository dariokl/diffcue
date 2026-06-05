# diffcue

Turn a git diff into review cues for humans.

`diffcue` is intended to be a small CLI tool that turns changed code into a Markdown checklist for pull request reviewers.

The current CLI collects changed file paths and unified diff text from git, matches built-in review cue rules, and prints a Markdown checklist.

## Usage

Print help:

```sh
diffcue --help
```

Print version:

```sh
diffcue --version
```

Generate a checklist for local workspace changes, including unstaged, staged, and untracked file paths:

```sh
diffcue
```

Generate a checklist for a single git range:

```sh
diffcue main...HEAD
```

Write the checklist to a file:

```sh
diffcue main...HEAD --output checklist.md
```

The checklist includes matched changed areas, review items, matched files, review focus, and size warnings for large diffs.

Run commands from inside a git repository. Git failures are reported on stderr with a non-zero exit code.

Untracked files are included in the no-range file list so new files can still trigger path-based review cues in later phases. Range mode only reports files from the requested git range.

## Configuration

By default, `diffcue` uses built-in review cue rules. Add `.diffcue.yml` to the current working directory to use project-specific rules instead:

```yml
rules:
  - id: custom_auth
    title: Custom auth
    paths:
      - "src/auth/**"
    terms:
      - token
    checklist:
      - Check token handling
```

Each rule requires `id`, `title`, `paths`, `terms`, and `checklist`. Invalid config is reported on stderr with a non-zero exit code.

## Development

Requires Node.js 22 or newer.

Install dependencies:

```sh
npm install
```

Build the TypeScript source:

```sh
npm run build
```

Run tests:

```sh
npm test
```

Typecheck source and tests:

```sh
npm run typecheck
```

## Scope

`diffcue` should stay focused on:

```txt
git diff -> review cues -> checklist markdown
```

It is not intended to be a bug detector, security scanner, AI reviewer, GitHub bot, or replacement for human judgment.
