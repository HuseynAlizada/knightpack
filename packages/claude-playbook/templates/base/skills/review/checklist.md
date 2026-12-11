# Code Review Checklist

## TypeScript

- [ ] No `any` type — `unknown` + type guard is used
- [ ] All props are typed (`interface ComponentProps`)
- [ ] API responses are typed
- [ ] `as` type assertion is minimal; if present, it has an explanation

## React & Hooks

- [ ] Named export (`export const`) — no default export
- [ ] Hooks are not called conditionally or inside loops
- [ ] `useEffect` dependency array is correct (not empty, or explained)
- [ ] `useMemo`/`useCallback` used where needed
- [ ] Component is under 250 lines
- [ ] No component defined inside another component

## Code quality

- [ ] Import order follows the convention
- [ ] Boolean variables start with `is/has/should`
- [ ] Event handlers have `handle` prefix
- [ ] `console.log`/`debugger` removed
- [ ] No hardcoded text — uses `t('key')`

## Performance

- [ ] Large lists are virtualized (antd Table virtual, or react-virtual)
- [ ] No unnecessary re-renders
- [ ] Expensive computations wrapped in `useMemo`

## Security

- [ ] No `dangerouslySetInnerHTML`
- [ ] No hardcoded token/password
- [ ] User input validated with Zod
- [ ] API error messages not exposed to the user
- [ ] External links have `rel="noopener noreferrer"`

## Tests

- [ ] Tests written for new features
- [ ] Happy path + error case tested
- [ ] Test names follow `should ... when ...` format

## Git

- [ ] Commit format matches `.husky/commit-msg` (commit-sheriff)
- [ ] MR title is in the correct format
- [ ] Ticket ID is present in the branch name
