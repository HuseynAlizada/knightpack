---
description: Reads staged changes and commits with a husky-compliant message. Optionally pushes.
disable-model-invocation: true
---

## Commit format — read from husky

!`if [ -f .husky/commit-msg ]; then echo "=== .husky/commit-msg ==="; cat .husky/commit-msg; else echo "No husky — using default format: (TICKET) type(scope): message"; fi`

## TypeScript check

!`npm run type-check 2>&1 | tail -15`

## Staged changes

!`git diff --cached --stat`

!`git diff --cached`

## Current branch

!`git branch --show-current`

---

## Instructions

**First — detect the mode from the user's message:**

- `/commit` with no arguments → **commit-only** mode
- `/commit push` (or any argument mentioning push) → **commit-and-push** mode
- Any other argument → use your judgment to interpret it

**Then follow these steps:**

1. **Read the commit format** from `valid_commit_regex` in `.husky/commit-msg` above — that is the source of truth
   - If no husky: use default format `(TICKET) type(scope): message` (add `[MODULE]` after the ticket when `.commitsheriffrc.json` has `useModules: true`)

2. **If there are TypeScript errors:**
   - Do not prepare a commit message
   - Say "Type-check errors found, fix these first:" + list of file:line errors

3. **Prepare the commit message** from staged changes:
   - Derive module, type, and scope from the staged files

4. **Commit immediately — no confirmation:**

```bash
git commit -m "(TICKET) type(scope): message"
```

> **IMPORTANT:** Never add `Co-Authored-By` or any trailer lines to the commit message.

5. **If commit-and-push mode — push immediately after commit:**

```bash
git push origin <current-branch>
```
