---
description: Finds any types in a file and replaces them with proper TypeScript types
argument-hint: <file path>
---

Fix `any` types in this file: **$ARGUMENTS**

## Read the file

!`cat $ARGUMENTS 2>/dev/null || echo "File not found: $ARGUMENTS"`

## Find `any` types

!`grep -n ": any\|as any\|<any>\|any\[\]" $ARGUMENTS 2>/dev/null`

---

## Replacement rules

| `any` usage           | Correct alternative                              |
| --------------------- | ------------------------------------------------ |
| `const x: any`        | Determine a concrete type                        |
| `as any`              | `as unknown as TargetType`                       |
| `(e: any) => {}`      | `(e: React.ChangeEvent<HTMLInputElement>) => {}` |
| `data: any`           | Zod schema for API response + `z.infer<>`        |
| `props: any`          | Create an interface                              |
| `Record<string, any>` | `Record<string, unknown>` or a concrete type     |
| `any[]`               | `unknown[]` or `SpecificType[]`                  |
| `(arg: any) => any`   | `<T>(arg: T) => T` (generic)                     |

## Approach

1. Understand what each `any` holds
2. Look at the real data structure (API response, props, etc.)
3. If possible, create a Zod schema — `z.infer<typeof schema>` gives the type
4. Use `unknown` + type guard (if runtime checking is needed)
5. Write a generic (for reusable functions)

## Type guard example

```typescript
// instead of any
function isApiError(value: unknown): value is ApiError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'error' in value &&
    typeof (value as ApiError).error === 'string'
  );
}

// Usage
if (isApiError(response)) {
  console.error(response.error); // TypeScript knows it's a string
}
```

## After changes

```bash
npm run type-check
```

If there are errors, show me and we'll solve them together.
