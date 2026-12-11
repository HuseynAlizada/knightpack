---
description: Creates a Zod schema + types from JSON or a TypeScript type
argument-hint: (paste JSON or provide file path)
---

Create a Zod schema from the following: **$ARGUMENTS**

If no argument is provided, ask the user to paste a JSON or TypeScript type.

---

## Conversion rules

| JSON/TS type           | Zod equivalent                 |
| ---------------------- | ------------------------------ |
| `string`               | `z.string()`                   |
| `number`               | `z.number()`                   |
| `boolean`              | `z.boolean()`                  |
| `null`                 | `z.null()`                     |
| `undefined / optional` | `.optional()`                  |
| `null \| string`       | `z.string().nullable()`        |
| `string[]`             | `z.array(z.string())`          |
| `Record<string, T>`    | `z.record(z.string(), schema)` |
| `enum`                 | `z.enum(['a', 'b'])`           |
| date string            | `z.string().datetime()`        |
| ID (uuid)              | `z.string().uuid()`            |
| email                  | `z.string().email()`           |

## Output format

```typescript
import { z } from 'zod';

// Schema
export const entitySchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  status: z.enum(['active', 'inactive']),
  createdAt: z.string().datetime(),
  parentId: z.string().uuid().nullable(),
  tags: z.array(z.string()).optional(),
});

// Array variant
export const entityListSchema = z.array(entitySchema);

// API response wrapper (when needed)
export const entityResponseSchema = z.object({
  data: entitySchema,
});

// TypeScript types (via z.infer — don't create a separate interface)
export type Entity = z.infer<typeof entitySchema>;
export type EntityList = z.infer<typeof entityListSchema>;
```

## Usage

```typescript
// parse — throws error (when validation fails)
const entity = entitySchema.parse(apiResponse);

// safeParse — doesn't throw, returns result object
const result = entitySchema.safeParse(apiResponse);
if (!result.success) {
  console.error(result.error.issues);
}
```
