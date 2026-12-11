---
description: Reviews code for a GitLab MR or branch, checks against checklist.md
disable-model-invocation: true
argument-hint: <branch-name or MR-number>
---

## Diff to review

!`git diff origin/dev...$ARGUMENTS 2>/dev/null || echo "Branch not found: $ARGUMENTS. Check available branches: git branch -r"`

---

Read the `checklist.md` file in this skill's folder and check each item.

## Review format

For each finding:

````
**[Category] [Severity]**
File: `src/path/to/file.tsx:42`
Problem: what is wrong
Fix:
```typescript
// correct code example
````

```

**Categories:** Bug | TypeScript | Performance | Security | Style | Test
**Severity:** 🔴 Critical | 🟠 Major | 🟡 Minor | 💬 Nitpick

---

## Review summary (at the end)

### ✅ Positives
- ...

### ❌ Critical / Major findings
- ...

### 💡 Recommendations
- ...

### Verdict
- [ ] Ready to merge
- [ ] Minor fixes needed (not blocking)
- [ ] Major fixes needed (don't merge)
```
