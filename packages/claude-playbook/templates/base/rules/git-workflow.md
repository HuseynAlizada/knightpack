# Git Workflow

## Source of Truth

Branch and commit formats are enforced by `commit-sheriff`:

```
.commitsheriffrc.json   → project key, modules, branch types, commit types
.husky/pre-commit       → branch name check + lint-staged + type-check + related tests
.husky/commit-msg       → commit message check
```

Always read `.commitsheriffrc.json` before creating a branch or a commit.

## Branch Format

```
<type>/<PROJECT>-<NUMBER>-<description>
<type>/<MODULE>-<PROJECT>-<NUMBER>-<description>   (useModules: true)
```

- **Types:** `branchTypes` from `.commitsheriffrc.json`
- **Description:** lowercase, hyphen-separated, 3–5 words

## Commit Format

```
(PROJECT-NUMBER) type(scope): message
(PROJECT-NUMBER) [MODULE] type(scope): message   (useModules: true)
```

- **Types:** `types` from `.commitsheriffrc.json`
- **Scope:** optional — affected component name
- With modules, `[MODULE]` must match the module in the branch name

## MR Rules

- MR title follows commit format
- Description: what changed + why
- Merge target: `dev` (not `main` or `master`)
- Do not merge without CI passing
- Minimum 1 reviewer
- Draft MRs must have `Draft:` prefix

## General

- One logical change per commit
- `git commit --amend` only for unpushed commits
