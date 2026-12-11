---
description: Creates an MSW v2 mock handler — for development before the API is ready
argument-hint: <method> <endpoint> [module]
---

Create an MSW v2 mock handler for: **$ARGUMENTS**

Check the existing mock structure:

!`find src/mock -name "*.ts" | head -10 2>/dev/null || echo "src/mock not found"`

!`cat src/mock/handlers/index.ts 2>/dev/null | head -30`

---

## File to create

`src/mock/handlers/[module].handlers.ts` — following the same structure as existing files:

```typescript
import { http, HttpResponse, delay } from 'msw';

// GET — list
const getEntitiesHandler = http.get('/api/entities', async ({ request }) => {
  await delay(300); // simulate real network

  const url = new URL(request.url);
  const page = url.searchParams.get('page') ?? '1';

  return HttpResponse.json({
    data: [
      {
        id: '1',
        // entity fields
      },
    ],
    total: 1,
    page: Number(page),
  });
});

// GET — single item
const getEntityHandler = http.get('/api/entities/:id', async ({ params }) => {
  await delay(200);
  const { id } = params;

  if (id === 'not-found') {
    return HttpResponse.json(
      { error: 'Not found' },
      { status: 404 }
    );
  }

  return HttpResponse.json({ data: { id, /* fields */ } });
});

// POST
const createEntityHandler = http.post('/api/entities', async ({ request }) => {
  await delay(400);
  const body = await request.json();

  return HttpResponse.json(
    { data: { id: 'new-id', ...body } },
    { status: 201 }
  );
});

export const [module]Handlers = [
  getEntitiesHandler,
  getEntityHandler,
  createEntityHandler,
];
```

## Final step

Add the new handlers to `src/mock/handlers/index.ts`:

```typescript
import { [module]Handlers } from './[module].handlers';

export const handlers = [
  ...existingHandlers,
  ...[module]Handlers,
];
```

## Rules

- Always add `delay()` — for realistic network simulation
- Include error cases — use `not-found`, `server-error` IDs for testing
- Preserve the real API response structure
