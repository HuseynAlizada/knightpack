# Jira

## Ticket ID Format

```
<PROJECT>-[NUMBER]
```

`PROJECT` is the `project` key in `.commitsheriffrc.json`. When `useModules` is `true`, branches
also carry the module (`modules` in the same file).

## Ticket Types

| Type        | Description                           |
| ----------- | ------------------------------------- |
| Story       | New feature / user story              |
| Bug         | Defect in existing functionality      |
| Task        | Technical task (refactor, chore)      |
| Improvement | Enhancement to existing functionality |

## Status Flow

```
To Do → In Progress → Code Review → Testing → Done
```

- Start coding → **In Progress**
- Open MR → **Code Review**
- Hand to QA → **Testing**
- Merged → **Done**

## `/ticket` Command

When `/ticket <TICKET-ID>` is run, Claude:

1. Fetches ticket details
2. Prepares a technical plan
3. Lists files that will change
4. Waits for confirmation before writing code
