# diffcue

Turn a git diff into review cues for humans.

`diffcue` is a small CLI tool that reads a git diff, detects changed areas, matches them against simple rules, and prints a Markdown checklist reviewers can use during pull request review.

It does not claim that code is correct or incorrect. It only helps answer:

> What should a human reviewer pay attention to in this PR?

Most PRs say: "Please review."

That gives the reviewer no plan. `diffcue` looks at the diff and creates one:

> This PR touched auth, migrations, and email code. Here are the things worth checking.

The goal is not to replace reviewers. The goal is to make review more focused and consistent.

## Example

```sh
npx diffcue main...HEAD
```

Output:

```md
# PR Review Checklist

## Changed areas detected

- Auth / sessions
- Database migrations
- Email delivery

## Checklist

### Auth / sessions

- [ ] Test valid login still works
- [ ] Test invalid credentials fail
- [ ] Confirm passwords, tokens, or session IDs are not logged
- [ ] Check session expiration behavior

### Database migrations

- [ ] Confirm migration runs successfully
- [ ] Check rollback behavior
- [ ] Check whether existing data needs a backfill
- [ ] Check whether this migration may lock a large table

### Email delivery

- [ ] Test email is sent in the expected case
- [ ] Test email failure behavior
- [ ] Confirm email content does not expose sensitive data
```

## Usage

Review a branch against `main`:

```sh
diffcue main...HEAD
```

Review the current working tree:

```sh
diffcue
```

Print to a file:

```sh
diffcue main...HEAD --output checklist.md
```

## Configuration

`diffcue` uses built-in rules by default. Add `.diffcue.yml` to customize the checklist for your project.

Rule `terms` are case-insensitive substrings searched in added and removed diff lines.

```yml
rules:
  - id: auth_sessions
    title: Auth / sessions
    paths:
      - "**/*auth*"
      - "**/*session*"
      - "**/*password*"
      - "**/*token*"
    terms:
      - "password"
      - "token"
      - "session"
      - "jwt"
    checklist:
      - "Test valid login still works"
      - "Test invalid credentials fail"
      - "Confirm passwords, tokens, or session IDs are not logged"
      - "Check session expiration behavior"

  - id: database_migrations
    title: Database migrations
    paths:
      - "**/migrations/**"
      - "**/*migration*"
    terms:
      - "alter table"
      - "create table"
      - "drop table"
      - "add column"
      - "remove column"
    checklist:
      - "Confirm migration runs successfully"
      - "Check rollback behavior"
      - "Check whether existing data needs a backfill"
      - "Check whether this migration may lock a large table"
```

## Built-In Cues

If `.diffcue.yml` does not exist, `diffcue` should use default cues for common review areas:

- Auth / sessions
- Database migrations
- Payments / billing
- Email delivery
- Authorization
- Logging / sensitive data

Large PR warnings should be handled separately from cue matching.

## How Matching Works

A cue matches if either:

- Any changed file path matches one of the cue paths
- Any added or removed line contains one of the cue terms

For the first version, matching is intentionally simple and case-insensitive.

Example:

```txt
Changed file:
src/session-handler

Rule path:
**/*session*

Result:
Auth / sessions cue matches
```

Example:

```txt
Changed line:
- Logger.info("Reset token: #{token}")

Rule term:
token

Result:
Auth / sessions cue matches
Logging / sensitive data cue also matches
```

## What diffcue Is Not

`diffcue` is not:

- A bug detector
- A security scanner
- A replacement for human judgment

It is just:

```txt
git diff -> review cues -> checklist markdown
```
