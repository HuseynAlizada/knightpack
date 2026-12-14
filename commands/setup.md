---
description: Install the NAIC team npm packages (commit-sheriff, servios, everyday-helper, tanstack-cacher, ESLint plugins and more) in this project
argument-hint: "[--only=commit-sheriff,lint,team-libs] [--project=KEY] [--modules=A,B] [--dry-run]"
allowed-tools: Bash(npx @naic/setup:*), Bash(git status:*), Read
---

Set up the NAIC toolkit in the current project.

1. Run `git status --short`. If there are uncommitted changes, tell the user and ask whether to continue.
2. Run a dry run first and show its result to the user:
   `npx -y @naic/setup --yes --dry-run $ARGUMENTS`
3. Explain in a few lines what would be created, merged, skipped or left as a conflict.
4. Ask which parts to install and how to treat conflicts (skip / merge / overwrite). Do not choose for them.
5. Run the real install with their answers, always with `--yes` (the terminal here is not interactive):
   `npx -y @naic/setup --yes --only=<parts> --on-conflict=<choice> --project=<KEY> $ARGUMENTS`
6. Show the "Next steps" notes from the output and point to the backup folder if one was made.

Never run it without `--dry-run` before the user has confirmed.
