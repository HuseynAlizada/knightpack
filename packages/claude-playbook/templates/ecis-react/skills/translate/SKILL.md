---
description: Adds a new translation key to all language files and the Messages interface
argument-hint: <KEY> <az text> | <en text>
---

Add a new translation key: **$ARGUMENTS**

## Read existing files

!`cat src/packages/core/translations/i18n/locale/az.json`

!`cat src/packages/core/translations/i18n/locale/en.json`

!`cat src/packages/core/translations/i18n/messages.types.ts`

---

## Format

Argument format: `NAMESPACE.KEY | azerbaijani text | english text`

Example: `/translate PRISONER.SEARCH_PLACEHOLDER | Məhkum axtar... | Search prisoner...`

## Files to modify (3 files)

### 1. `src/packages/core/translations/i18n/locale/az.json`

```json
{
  "PRISONER.SEARCH_PLACEHOLDER": "Məhkum axtar..."
}
```

### 2. `src/packages/core/translations/i18n/locale/en.json`

```json
{
  "PRISONER.SEARCH_PLACEHOLDER": "Search prisoner..."
}
```

### 3. `src/packages/core/translations/i18n/messages.types.ts`

```typescript
export interface Messages {
  'PRISONER.SEARCH_PLACEHOLDER': string;
}
```

## Rules

- Key format: `NAMESPACE.KEY_NAME` — UPPER_SNAKE_CASE
- Namespace — module name: `COMMON`, `DMS`, `VMS`, `PRS`, `AUTH`, `STATUS`
- Check existing keys — if a similar one exists, don't create a new one
- Add in alphabetical order in the JSON file
- Add a field to the existing interface in `messages.types.ts`

## If no argument is provided

Ask the user:

1. Namespace (COMMON, DMS, VMS, etc.)
2. Key name
3. Azerbaijani text
4. English text
