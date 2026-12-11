---
description: Writes Vitest + Testing Library tests for an existing component or hook
argument-hint: <file path>
---

Write tests for this file: **$ARGUMENTS**

## Read the file

!`cat $ARGUMENTS 2>/dev/null || echo "File not found: $ARGUMENTS"`

## Check test utilities

!`find src/tests -name "*.ts" | head -10 2>/dev/null`

---

## Test file location

`$ARGUMENTS` → `${ARGUMENTS%.tsx}.test.tsx` (same folder)

## Test structure

```typescript
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, afterEach } from 'vitest';

import { renderWithProviders } from '~/tests/utils';
// if factory exists: import { createEntity } from '~/tests/factories';

import { ComponentName } from './ComponentName';

describe('ComponentName', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('render', () => {
    it('should render correctly with required props', () => {
      renderWithProviders(<ComponentName requiredProp="value" />);
      expect(screen.getByRole('...')).toBeInTheDocument();
    });

    it('should show loading state when isLoading is true', () => {
      renderWithProviders(<ComponentName isLoading />);
      expect(screen.getByRole('progressbar')).toBeInTheDocument();
    });
  });

  describe('interactions', () => {
    it('should call onSelect with correct id when item is clicked', async () => {
      const onSelect = vi.fn();
      renderWithProviders(<ComponentName onSelect={onSelect} />);

      await userEvent.click(screen.getByRole('button', { name: /select/i }));

      expect(onSelect).toHaveBeenCalledWith('expected-id');
      expect(onSelect).toHaveBeenCalledTimes(1);
    });
  });

  describe('error handling', () => {
    it('should display error message when API fails', async () => {
      // simulate error with MSW
      renderWithProviders(<ComponentName />);

      await waitFor(() => {
        expect(screen.getByText(/error/i)).toBeInTheDocument();
      });
    });
  });
});
```

## Rules

- Test name: `should [what happens] when [condition]`
- Use `userEvent`, not `fireEvent`
- Use `waitFor` for async state changes
- Use `vi.fn()` to mock handlers
- Separate `it` block for each test
- Use `within()` to check inside a specific element
- Don't create snapshot tests

## Minimum test count

Read the component and determine:

1. Render test (default state)
2. Loading state (if applicable)
3. Error state (if applicable)
4. Main user interaction (click, submit, change)
5. Props working correctly
