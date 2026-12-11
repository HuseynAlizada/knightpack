---
description: Creates and checks out a husky-compliant branch based on a Jira ticket number
argument-hint: <TICKET-ID> (e.g. PROJ-1093)
disable-model-invocation: true
---

## Current state

!`git branch --show-current`

!`git status --short`

## Existing branches (matching ticket number)

!`git branch --list 2>/dev/null | grep -i "$ARGUMENTS" | head -5; git branch -r 2>/dev/null | grep -i "$ARGUMENTS" | head -5`

## Project branch format — read from husky

!`if [ -f .husky/pre-commit ]; then echo "=== .husky/pre-commit ==="; cat .husky/pre-commit; else echo "No husky — using default format"; fi`

---

Ticket: **$ARGUMENTS**

Fetch ticket details from Jira MCP. If MCP is not available, ask the user for the ticket title.

## How to build the branch name

1. Read `valid_branch_regex` from `.husky/pre-commit` above — that is the source of truth
2. If no husky, use default format: `feature|bugfix|improvement|hotfix/TICKET-ID-description`
3. Check ticket type: Story/Feature → `feature`, Bug → `bugfix`, Improvement → `improvement`, Hotfix → `hotfix`
4. Build description from ticket ID + title: lowercase, hyphen-separated, 3–5 words
5. Combine and show the result

## Response format

Show the branch name.

If a branch with that name already exists (in the list above) — notify the user:

> "This branch already exists. Do you want to switch to it, or should we use a different name?"

If it doesn't exist, prepare this command:

```bash
git checkout -b <branch-name>
```

**Get confirmation before executing.**
