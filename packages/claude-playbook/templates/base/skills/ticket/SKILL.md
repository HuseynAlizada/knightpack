---
description: Analyzes a Jira ticket and prepares a technical plan with implementation steps
argument-hint: <TICKET-URL>
---

Analyze this Jira ticket: **$ARGUMENTS**

The argument is a full Jira URL (e.g. `https://az-naic.atlassian.net/browse/PROJ-1093`).
Extract the ticket ID from the last path segment and fetch ticket details using the Jira MCP server.
If the Jira MCP server is not active, ask the user to paste the ticket description.

---

## Respond in the following format:

### Ticket Summary

One sentence — what is being requested.

### Acceptance Criteria

- [ ] Criterion 1
- [ ] Criterion 2

### Technical Plan

**Files that will change:**

```
src/app/[module]/...
```

**Required new components:**

- `ComponentName` — what it does

**API endpoints:**

- `GET /api/...` — for fetching data
- `POST /api/...` — for creating

**State changes:**

- React Query: is a new query key needed?
- Jotai: is a new atom needed?

### Test Scenarios

1. Happy path: ...
2. Error case: ...
3. Edge case: ...

### Potential Risks

- What could cause difficulties

---

**Waiting for confirmation before starting implementation.**
If you agree with the plan, type "start". If you want changes, let me know.
