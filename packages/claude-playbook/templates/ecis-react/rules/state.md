---
paths:
  - '**/*.atom.ts'
  - 'src/**/atoms/**'
---

# State Management

## When to Use What

| Scope            | Tool            | Example                                       |
| ---------------- | --------------- | --------------------------------------------- |
| Local UI state   | `useState`      | `const [isOpen, setIsOpen] = useState(false)` |
| Global app state | Jotai atom      | dictionary data, user session, sidebar state  |
| Server state     | TanStack Query  | `useQuery`, `useMutation`                     |
| Form state       | react-hook-form | `useForm`, `Controller`                       |

## Jotai Atom Pattern

```typescript
// dictionary.atom.ts
import { atom } from 'jotai';
import type { IDictionary } from '~/app/_shared/models/dictionary.model';

// Base atom
export const dictionaryAtom = atom<IDictionary[]>([]);

// Derived (read-only)
export const activeDictionaryAtom = atom((get) => get(dictionaryAtom).filter((d) => d.isActive));

// Write atom
export const setDictionaryAtom = atom(null, (_get, set, update: IDictionary[]) =>
  set(dictionaryAtom, update),
);
```

## Rules

- Global atoms live in `app/_shared/atoms/`
- Module-scoped atoms live in `app/{module}/shared/atoms/`
- File name: `[resource].atom.ts`
- Never duplicate server state in Jotai — use TanStack Query for server data
- Derived atoms are preferred over computing values in components
- `atomWithStorage` for persisted state (e.g., theme, language preference)
