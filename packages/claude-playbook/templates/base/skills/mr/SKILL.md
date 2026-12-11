---
description: Creates a GitLab Merge Request — automatically fills title, description, labels
disable-model-invocation: true
---

## Preparation

Learn the current branch:

!`git branch --show-current`

!`git log origin/dev..HEAD --oneline`

!`git diff origin/dev..HEAD --stat`

---

Based on this information:

1. Extract the **ticket ID** from the branch name (e.g. `bugfix/PROJ-1093-...` → `PROJ-1093`)
2. Prepare the **MR title** based on commit messages (in commit format: `(TICKET) type: description`)
3. Fill in the **description** template:

```markdown
## What changed

- ...

## Why

Jira: [TICKET-ID](${JIRA_URL}/browse/TICKET-ID)

## How it was tested

- [ ] Manual test in dev environment
- [ ] Unit tests written
- [ ] CI passed

## Screenshots (if applicable)
```

4. Execute immediately — no confirmation:

```bash
glab mr create \
  --target-branch dev \
  --title "(TICKET) type: description" \
  --description "$(cat <<'EOF'
## What changed
...
EOF
)" \
  --label "frontend"
```
