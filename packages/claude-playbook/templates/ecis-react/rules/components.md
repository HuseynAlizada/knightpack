---
paths:
  - '**/*.tsx'
---

# Component Patterns

## File Structure

```
ComponentName/
├── ComponentName.tsx
├── ComponentName.types.ts
├── ComponentName.styles.ts
├── index.ts                  ← re-exports default
└── ui/                       ← sub-components
    └── SubComponent/
```

## Component Shape

Write sections in this exact order:

```typescript
// 1. Imports (see code-style.md for order)

// 2. Types
interface IUserCardProps {
  userId: string;
  isActive: boolean;
  onSelect?: (id: string) => void;
}

// 3. Component
const UserCard = ({ userId, isActive, onSelect }: IUserCardProps) => {
  // a. Hooks (always at the top)
  const { t } = useTranslation();
  const navigate = useNavigate();

  // b. State
  const [isExpanded, setIsExpanded] = useState(false);

  // c. Queries / derived values
  const { data: user, isLoading } = useUserQuery(userId);

  // d. Handlers
  function onClick() {
    onSelect?.(userId);
  }

  // e. Effects (only for side-effects, keep minimal)
  useEffect(() => {
    // reason this can't be derived
  }, [userId]);

  // f. Render
  if (isLoading) return <Spin />;

  return <StyledWrapper onClick={onClick}>...</StyledWrapper>;
};

export default UserCard;
```

## Rules

- Props interface always named `I[ComponentName]Props`
- No prop drilling more than 2 levels — lift state or use context/atom
- Avoid `React.FC` — use plain function with typed props
- Conditional rendering: use early return for loading/error, not nested ternaries
- Inline conditional rendering (not a whole-component early return): use the shared `Show` component from `~/packages/ui-kit` (`<Show when={cond}>...</Show>`, optional `fallback` prop) instead of `{cond && <JSX />}`
- Route pages contain no business logic — delegate to child components
- Event handlers use the `on` prefix, same as the prop they implement or forward to (`function onClick() {}`, not `handleClick`) — see `general.md`
- Event handlers are named function declarations, not arrow functions assigned to a `const` — `function onClick() {}`, not `const onClick = () => {}` (see `code-style.md` for why)
- Internal render/shape-prop interfaces (e.g. custom recharts shape/label renderers) must be defined in `[Name].types.ts`, never inline in the component file, even when not exported — by convention these omit the `I` prefix to distinguish them from the component's own `I[ComponentName]Props`
