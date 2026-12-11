---
description: Scans the codebase for anti-patterns — technical debt audit
disable-model-invocation: true
argument-hint: [src/path] (leave empty to scan all of src/)
---

## Scan target

!`find ${ARGUMENTS:-src} -name "*.ts" -o -name "*.tsx" 2>/dev/null | head -5`

Search for the following problems across `${ARGUMENTS:-src}` and prepare a report.

---

## Anti-patterns to check

**1. `any` type usage**
!`grep -rn ": any\|as any\|<any>" ${ARGUMENTS:-src} --include="*.ts" --include="*.tsx" | grep -v "//.*any" | wc -l` occurrences found
!`grep -rn ": any\|as any\|<any>" ${ARGUMENTS:-src} --include="*.ts" --include="*.tsx" | grep -v "//.*any" | head -20`

**2. Default export usage**
!`grep -rn "^export default" ${ARGUMENTS:-src} --include="*.ts" --include="*.tsx" | wc -l` occurrences found
!`grep -rn "^export default" ${ARGUMENTS:-src} --include="*.ts" --include="*.tsx" | head -20`

**3. console.log in production code**
!`grep -rn "console\.\(log\|warn\|error\|info\)" ${ARGUMENTS:-src} --include="*.ts" --include="*.tsx" | grep -v "\.test\." | grep -v "//.*console" | wc -l` occurrences found
!`grep -rn "console\.\(log\|warn\|error\|info\)" ${ARGUMENTS:-src} --include="*.ts" --include="*.tsx" | grep -v "\.test\." | grep -v "//.*console" | head -15`

**4. Boolean naming violations (missing is/has/should prefix)**
!`grep -rn "const \(loading\|visible\|open\|active\|disabled\|enabled\|show\|hide\)\b" ${ARGUMENTS:-src} --include="*.tsx" | head -15`

**5. dangerouslySetInnerHTML (XSS risk)**
!`grep -rn "dangerouslySetInnerHTML" ${ARGUMENTS:-src} --include="*.tsx" | head -10`

**6. Components over 250 lines**
!`find ${ARGUMENTS:-src} -name "*.tsx" | while read f; do lines=$(wc -l < "$f"); if [ "$lines" -gt 250 ]; then echo "$lines lines: $f"; fi; done | sort -rn | head -15`

**7. Inline style usage**
!`grep -rn "style={{" ${ARGUMENTS:-src} --include="*.tsx" | grep -v "\.test\." | wc -l` occurrences found
!`grep -rn "style={{" ${ARGUMENTS:-src} --include="*.tsx" | grep -v "\.test\." | head -10`

**8. Components without test files**
!`find ${ARGUMENTS:-src} -name "*.tsx" | grep -v "\.test\." | while read f; do base="${f%.tsx}"; if [ ! -f "${base}.test.tsx" ]; then echo "$f"; fi; done | grep -v "index\|types\|constants" | head -20`

---

Based on the results above, prepare a report in the following format:

## Scan Report

### Summary table

| Problem        | Count | Priority |
| -------------- | ----- | -------- |
| `any` type     | N     | 🔴       |
| Default export | N     | 🟠       |
| console.log    | N     | 🟠       |
| ...            |       |          |

### Most critical findings

Top 3–5 files + specific lines from each category.

### Recommended order of work

Which to fix first and why.
