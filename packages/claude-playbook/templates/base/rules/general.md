# General Rules

## Code Quality

- No `any` — use `unknown` + type guard
- Never add comments to changed or new files — no `//`, `/* */`, or JSX comments; the only exception is the comment required above a `useEffect` with an empty dependency array
- Do not remove comments that already exist in a file unless the user asks
- No inline `style={{}}` for static values — use styled-components or class names
- No over-engineering — only build what is asked
- No array index as JSX key — always use a stable unique identifier
- Max ~250 lines per file — split when exceeded
- Never define a component inside another component — create a separate file
- No module-level constants, derived/computed data, or pure helper functions in a component file — extract to `[Name].const.ts` (static/derived values) or `[Name].utils.ts` (functions parameterized by props/runtime values)

## Naming — Files

| Pattern                 | Example                       | Usage                                                                        |
| ----------------------- | ----------------------------- | ---------------------------------------------------------------------------- |
| `[Name].tsx`            | `Button.tsx`                  | React components                                                             |
| `[Name].types.ts`       | `Button.types.ts`             | Type & interface definitions                                                 |
| `[Name].styles.ts`      | `Button.styles.ts`            | Styled-components                                                            |
| `[Name].const.ts`       | `AgeRangeChart.const.ts`      | Component-scoped constants & derived/computed data                           |
| `[Name].utils.ts`       | `CaseStatusPieChart.utils.ts` | Component-scoped pure helper functions parameterized by props/runtime values |
| `[Name].model.ts`       | `Prisoner.model.ts`           | Data model types                                                             |
| `[Name].service.ts`     | `Auth.service.ts`             | Service classes                                                              |
| `[Name].repo.ts`        | `Auth.repo.ts`                | Repository files                                                             |
| `use[Name]Query.ts`     | `usePrisonerQuery.ts`         | React Query read hooks                                                       |
| `use[Name]Mutation.ts`  | `useCreateMutation.ts`        | React Query write hooks                                                      |
| `generate[Name]Mock.ts` | `generatePrisonerMock.ts`     | Mock data generators                                                         |
| `[resource].atom.ts`    | `dictionary.atom.ts`          | Jotai atoms                                                                  |

## Naming — Identifiers

- **Folders/files (component):** PascalCase — `Button/`, `PrisonerDetails/`
- **Folders/files (non-component):** camelCase — `api/`, `hooks/`, `utils/`
- **Variables & functions:** camelCase
- **Descriptive names required:** no generic names like `items`, `data`, `list`, `value`, `temp` — name reflects what it holds, e.g. `ageRangeItems` not `items`, `prisonerList` not `list`
- **Query/mutation hook results:** always alias generic fields at destructure time to an entity-specific name — `data`, `isFetching`, `isError`, `isSuccess`, `isLoading` are banned as bare identifiers just like `data`/`list`/`value` above. `const { data: rolesData, isFetching: isRolesFetching, isError: isRolesError, isSuccess: isRolesSuccess } = useRolesListQuery(...)`, never `const { data, isFetching } = useRolesListQuery(...)` — see `api-layer.md`
- **Boolean prefix (required):** `is`, `has`, `can`, `should`, `will`, `are`
- **Handler prefix:** `on` — applies both to the prop/callback signature (`onSelect: (id: string) => void`) and to the function that implements it inside the component (`function onClick() { onSelect(id); }`); never `handleClick`/`handleSelect`
- **Getter prefix:** `get`
- **Interface prefix:** `I` — `IButtonProps`, `ILayout`
- **Type alias prefix:** `T` — `TOption`, `TQueryParams`
- **Enums:** no prefix — `BaseSizes`, `UserStatus`
- **Constants:** `UPPER_SNAKE_CASE` — `MAX_PAGE_SIZE`

## Exports

- `export default` for components, classes, and single-export files
- Named `export` for enums, constants, and multiple exports
- Every component folder must have `index.ts` re-exporting the default
- Always use `import type` for type-only imports

## Components

- Sub-components with their own props → own folder, never inline in parent
- 3+ identical JSX blocks → extract to sub-component with props
- `useEffect` dependency array must never be empty without a comment explaining why

## Behaviour

- Read the file before editing it
- Confirm plan before writing code for tasks touching 3+ files
- Ask before making changes outside the described scope
- Read `.husky/pre-commit` and `.husky/commit-msg` for branch/commit format
- Run `npm run type-check` before committing
