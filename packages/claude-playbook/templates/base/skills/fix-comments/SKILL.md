---
description: Reads MR comments and fixes code. "all" — AI + developer, "dev" — developer comments only.
argument-hint: [all|dev]
---

## Current MR details

!`glab mr view --output json 2>/dev/null | jq -r '"IID: \(.iid)\nBranch: \(.source_branch)\nTarget: \(.target_branch)\nURL: \(.web_url)"' 2>/dev/null || echo "MR not found — is glab mr view working?"`

## All MR comments (non-system)

!`MR_IID=$(glab mr view --output json 2>/dev/null | jq -r '.iid') && glab api "projects/:fullpath/merge_requests/$MR_IID/notes?per_page=100&sort=asc" 2>/dev/null | jq -r '.[] | select(.system == false) | "---\nAuthor: \(.author.name) (@\(.author.username))\nBot: \(.author.bot // false)\n\(.body)"' 2>/dev/null || echo "Could not fetch comments"`

---

Analyze the MR comments above.

## Mode

Argument: **`$ARGUMENTS`**

- `all` → consider all AI (Claude) + developer comments
- `dev` → consider developer comments only; **skip** comments starting with `## 🤖 AI Code Review` and authors with `Bot: true`
- empty → ask the user:

If `$ARGUMENTS` is empty, ask the user:

> **Which comments do you want to fix?**
>
> 1. **All** — Claude AI review comments + team member comments
> 2. **Developer Only** — only comments written by team members (skip AI review)

## Operation sequence

1. Read MR comments from the output above
2. Filter according to selected mode:
   - **all**: all non-system comments
   - **dev**: remove comments starting with `## 🤖 AI Code Review`, remove those with `Bot: true`
3. For each comment:
   - Understand what problem is being discussed (file, line, issue)
   - Read that file
   - Apply the specific fix
4. List the modified files
5. Summary at the end: `N comments, N files modified`

## Rules

- For each fix, explain in one sentence why you made this change
- Don't make additional changes unrelated to the comment
- If a fix isn't possible (architecture decision, missing info) — ask the user
- After all fixes are complete, show `git diff --stat`
