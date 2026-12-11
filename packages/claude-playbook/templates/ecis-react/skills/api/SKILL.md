---
description: Creates a React Query hook, Zod schema, and TypeScript types for an API endpoint
argument-hint: <endpoint> <method> [module]
---

Create a full data layer for this API endpoint: **$ARGUMENTS**

## Files to create

Check the existing project structure (`src/app/[module]/`) and write to the appropriate location.

### 1. Zod Schema + TypeScript Types

```typescript
// src/app/[module]/api/[entity].schema.ts
import { z } from 'zod';

export const entitySchema = z.object({
  id: z.string(),
  // fill in based on endpoint
});

export type Entity = z.infer<typeof entitySchema>;
```

### 2. Service + Repository

```typescript
// src/app/[module]/api/services/[Entity].service.ts
import { ServiceNames } from '~/packages/core';
import ClientService from '~/app/_shared/services/ClientService';
import [Entity]ServiceEndpoints from '../endpoints/[Entity].endpoint';

class [Entity]Service extends ClientService {
  constructor() {
    super({ useMock: false, serviceName: ServiceNames.[MODULE] });
  }

  async get[Entities](query: Record<string, unknown>) {
    return await this.get<[Entity]ListResponse>({ endpoint: [Entity]ServiceEndpoints.get[Entities](query) });
  }
}

export default new [Entity]Service();
```

```typescript
// src/app/[module]/api/repository/[Entity].repo.ts
import { buildListQuery } from '~/packages/core/lib/utils';
import [Entity]Service from '../services/[Entity].service';

const [Entity]Repo = {
  async get[Entities](query: [Entity]ListQuery): Promise<[Entity]ListResponse> {
    return [Entity]Service.get[Entities](buildListQuery(query));
  },
};

export default [Entity]Repo;
```

### 3. React Query Hooks

Follow the patterns from `api-layer.md` exactly.

**Query hook:**

```typescript
// src/app/[module]/api/queries/use[Entity]ListQuery.ts
import { useQuery, type UseQueryOptions } from '@tanstack/react-query';
import type { ApiErrorResponse } from '~/packages/core';
import [Module]QueryKeys from '~/app/[module]/shared/constants/[Module]QueryKeys';
import [Entity]Repo from '../repository/[Entity].repo';

interface Props {
  query: [Entity]ListQuery;
  options?: UseQueryOptions<[Entity]ListResponse, ApiErrorResponse>;
}

const use[Entity]ListQuery = ({ query, options }: Props) =>
  useQuery<[Entity]ListResponse, ApiErrorResponse>({
    queryKey: [[Module]QueryKeys.[ENTITY]_LIST, query],
    queryFn: () => [Entity]Repo.get[Entities](query),
    ...options,
  });

export default use[Entity]ListQuery;
```

**Mutation hook — use `useCustomMutation` from `~/packages/core`, always with `isNotify: true`:**

```typescript
// src/app/[module]/api/queries/useCreate[Entity].ts
import { type CustomMutationOptions } from 'tanstack-cacher';
import { useCustomMutation } from '~/packages/core';
import [Module]QueryKeys from '~/app/[module]/shared/constants/[Module]QueryKeys';
import [Entity]Repo from '../repository/[Entity].repo';

const useCreate[Entity] = (options?: CustomMutationOptions<Create[Entity]Dto, Error, Create[Entity]Dto>) =>
  useCustomMutation({
    isNotify: true,
    mutationKey: [[Module]QueryKeys.CREATE_[ENTITY]],
    mutationFn: [Entity]Repo.create[Entity],
    ...options,
  });

export default useCreate[Entity];
```

## Requirements

- Service extends `ClientService` — never use raw axios or fetch
- Repository is a plain object using `buildListQuery` for list endpoints
- Mutations always use `useCustomMutation` from `~/packages/core` with `isNotify: true`
- Query keys come from a shared `[Module]QueryKeys` constants file
- Zod schemas live in `validations/` — never inline in components
- Write in order: endpoint → service → repo → queries
