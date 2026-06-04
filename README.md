# diffcue

Turn a git diff into review cues for humans.

`diffcue` is intended to be a small CLI tool that turns changed code into a Markdown checklist for pull request reviewers.

Phase one provides the TypeScript CLI skeleton, package entry point, argument validation, and tests. Git diff processing is not implemented yet.

## Usage

Print help:

```sh
diffcue --help
```

Run the current skeleton:

```sh
diffcue
```

Pass a single git range placeholder:

```sh
diffcue main...HEAD
```

The current command prints a placeholder message. Future phases will replace that with generated checklist Markdown.

## Development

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

## Scope

`diffcue` should stay focused on:

```txt
git diff -> review cues -> checklist markdown
```

It is not intended to be a bug detector, security scanner, AI reviewer, GitHub bot, or replacement for human judgment.
