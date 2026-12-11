---
description: Prepares a standup message based on recent commits and sends it to Slack
disable-model-invocation: true
argument-hint: [slack-channel] (default: #frontend)
---

## Commits from the last 24 hours

!`git log --since="24 hours ago" --oneline --author="$(git config user.name)" 2>/dev/null || git log -10 --oneline`

## Files changed today

!`git diff --stat HEAD~5..HEAD 2>/dev/null | tail -5`

---

Prepare a standup message based on the commits above.

## Format

```
*Yesterday:*
• [DMS] Added infinite scroll to prisoner search
• [VMS] Fixed meeting modal validation bug

*Today:*
• [ask the user]

*Blockers:*
• None
```

## Rules

- Write in English
- Express each commit in business language, not technical jargon
- Merge `refactor`, `chore`, `style` commits together
- Keep it short — one line per item
- Ask the user for the Today section

## After the message is ready

Ask the user:

1. Fill in the Today section, then send?
2. Target channel: **$ARGUMENTS** (if empty: `#frontend`)

If Slack MCP server is active, send directly to the channel after confirmation:

```
Send this message to #[channel] via Slack MCP: [message]
```

If Slack MCP is not available, show the message in a copyable format.
