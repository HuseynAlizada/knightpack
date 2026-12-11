---
description: Creates a React component following project standards — TypeScript, named export, with test file
argument-hint: <ComponentName> [module]
---

Create the following React component: **$ARGUMENTS**

---

## Component requirements

1. **TypeScript** — all props must be typed
2. **Named export** — `export const ComponentName`
3. **Props interface** — `interface ComponentNameProps { ... }`
4. **i18n** — use `useTranslation()` for text
5. **Ant Design** — use antd components for UI
6. **Styled Components or SCSS module** — no inline styles

## File structure

```
src/app/[module]/components/[ComponentName]/
├── [ComponentName].tsx      ← main component
├── [ComponentName].test.tsx ← vitest tests (at least 3)
└── index.ts                 ← re-export
```

## `index.ts` format

```typescript
export { ComponentName } from './ComponentName';
export type { ComponentNameProps } from './ComponentName';
```

## Minimum test requirements

1. Renders successfully (happy path)
2. Props are displayed correctly
3. Main user interaction works (click, submit, etc.)

---

Show me the component after creating it, then write the test file.
