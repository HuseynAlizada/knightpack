---
paths:
  - '**/*.test.ts'
  - '**/*.test.tsx'
  - 'src/tests/**'
---

# Testing

## File Placement

Test file lives in a `__tests__/` subfolder next to the source file:

```
src/app/dms/components/PrisonerCard/
├── PrisonerCard.tsx
├── __tests__/
│   └── PrisonerCard.test.tsx
└── index.ts
```

Same convention applies to `.utils.ts`, `.const.ts`, hooks (`use*.ts`), and validation schemas —
the `__tests__/` folder sits next to the file it covers, e.g. `utils/__tests__/registerDraft.utils.test.ts`.

## Mandatory Coverage

Every new file of the following kinds must ship with a test in `__tests__/` in the same commit:

- Components (`[Name].tsx`)
- Utils (`[Name].utils.ts`)
- Hooks (`use[Name]Query.ts`, `use[Name]Mutation.ts`, or any other custom hook)
- Constants files (`[Name].const.ts`) — only when they contain derived/computed logic (e.g. a
  function building an array from props/enums); plain static literals don't need a test asserting
  they equal themselves

## Test Structure

```typescript
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { render } from '~/tests/utils/test-utils';
import { generatePrisonerMock } from '~/app/prisoner/api/mocks/generatePrisonerMock';
import PrisonerCard from '../PrisonerCard';

describe('PrisonerCard', () => {
  it('should render prisoner name when data is loaded', async () => {
    const prisoner = generatePrisonerMock({ name: 'Test User' });
    render(<PrisonerCard prisoner={prisoner} />);
    expect(screen.getByText('Test User')).toBeInTheDocument();
  });

  it('should show loading state when isLoading is true', () => {
    render(<PrisonerCard isLoading />);
    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });

  it('should call onSelect when row is clicked', async () => {
    const onSelect = vi.fn();
    const prisoner = generatePrisonerMock();
    render(<PrisonerCard prisoner={prisoner} onSelect={onSelect} />);
    await userEvent.click(screen.getByRole('row'));
    expect(onSelect).toHaveBeenCalledWith(prisoner.id);
  });
});
```

## Rules

- Test name format: `should [expected behavior] when [condition]`
- One `describe` block per component/hook/function
- Minimum: happy path + error case + main user interaction
- Mock external dependencies (API, router, i18n); do not mock internal modules
- Clean up side effects in `afterEach` with `vi.clearAllMocks()`
- Use `render` from `~/tests/utils/test-utils`
- Use `generate[Name]Mock()` factories, not raw objects
- Use `userEvent` over `fireEvent` (more realistic)
- Use `waitFor` for async state assertions
- No snapshot tests — they are brittle
- MSW handlers go in `src/mock/handlers/`

## API Mocking (MSW)

```typescript
import { server } from '~/tests/utils/server';
import { http, HttpResponse } from 'msw';

it('should show error when API fails', async () => {
  server.use(http.get('/api/prisoners', () => HttpResponse.error()));
  render(<PrisonerList />);
  await waitFor(() => {
    expect(screen.getByText(/xəta baş verdi/i)).toBeInTheDocument();
  });
});
```
