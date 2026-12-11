---
paths:
  - '**/api/**/*.ts'
  - '**/models/*.ts'
  - '**/validations/*.ts'
  - '**/repository/*.ts'
---

# API Layer

## Folder Structure

```
src/app/[module]/
├── api/
│   ├── services/
│   │   ├── [Module].endpoint.ts           ← URL generators
│   │   └── [Module].service.ts            ← HTTP calls via ClientService
│   ├── repository/[Module].repo.ts        ← maps params, calls service
│   └── queries/
│       ├── use[Entity]ListQuery.ts
│       ├── use[Entity]Query.ts
│       ├── useCreate[Entity].ts
│       ├── useEdit[Entity].ts
│       └── useDelete[Entity].ts
├── models/
│   ├── [Entity].model.ts                  ← response + domain types
│   ├── Create[Entity].model.ts            ← DTOs
│   └── [Entity]Query.ts                   ← query param types
└── validations/
    └── create[Entity].schema.ts           ← Zod schema + FormData type
```

## Data Flow

```
Component → hook → repo → service → ClientService (HTTP)
```

## Patterns

**Endpoint** — plain object, URL strings, co-located with its service:

```typescript
// api/services/Roles.endpoint.ts
import { generateQuery } from 'everyday-helper';

const BASE = 'roles';

const RolesServiceEndpoints = {
  getRoles: (query: Record<string, unknown>) => `${BASE}?${generateQuery(query)}`,
  createRole: BASE,
  editRole: (id: number) => `${BASE}/${id}`,
  deleteRole: (id: number) => `${BASE}/${id}`,
};

export default RolesServiceEndpoints;
```

**Service** — extends `ClientService`, raw HTTP only:

```typescript
// api/services/Roles.service.ts
import { ServiceNames } from '~/packages/core';

import ClientService from '~/app/_shared/services/ClientService';

import RolesServiceEndpoints from './Roles.endpoint';

class RolesService extends ClientService {
  constructor() {
    super({ useMock: false, serviceName: ServiceNames.AUTH });
  }

  async getRoles(query: Record<string, unknown>) {
    return await this.get<RolesListResponse>({ endpoint: RolesServiceEndpoints.getRoles(query) });
  }

  async createRole(data: CreateRoleDto) {
    return await this.post<CreateRoleDto>({ data, endpoint: RolesServiceEndpoints.createRole });
  }

  async deleteRole(id: number) {
    return await this.delete<string>({ endpoint: RolesServiceEndpoints.deleteRole(id) });
  }
}

export default new RolesService();
```

**Repository** — plain object, applies `buildListQuery` for lists:

```typescript
// api/repository/Roles.repo.ts
import { buildListQuery } from '~/packages/core/lib/utils';

import RolesService from '../services/Roles.service';

const RolesRepo = {
  async getRoles(query: RolesListQuery): Promise<RolesListResponse> {
    return RolesService.getRoles(buildListQuery(query));
  },
  async createRole(data: CreateRoleDto): Promise<CreateRoleDto> {
    return RolesService.createRole(data);
  },
};

export default RolesRepo;
```

**Query hook** — `Props` interface with `query` + optional `options`:

```typescript
// api/queries/useRolesListQuery.ts
import { useQuery, type UseQueryOptions } from '@tanstack/react-query';

import SettingsQueryKeys from '~/app/settings/shared/constants/SettingsQueryKeys';

import RolesRepo from '../repository/Roles.repo';

import type { ApiErrorResponse } from '~/packages/core';

interface Props {
  query: RolesListQuery;
  options?: UseQueryOptions<RolesListResponse, ApiErrorResponse>;
}

const useRolesListQuery = ({ query, options }: Props) =>
  useQuery<RolesListResponse, ApiErrorResponse>({
    queryKey: [SettingsQueryKeys.ROLES_LIST, query],
    queryFn: () => RolesRepo.getRoles(query),
    ...options,
  });

export default useRolesListQuery;
```

**Consuming a query hook in a component** — alias every generic field to an entity-specific
name at destructure time, including the boolean status flags, not just `data`:

```typescript
// components/RolesListTable/RolesListTable.tsx
const {
  data: rolesData,
  isError: isRolesError,
  isSuccess: isRolesSuccess,
  isFetching: isRolesFetching,
} = useRolesListQuery({ query });

// ❌ const { data, isError, isSuccess, isFetching } = useRolesListQuery({ query });
```

**Mutation hook** — `useCustomMutation` with `isNotify: true`:

```typescript
// api/queries/useCreateRole.ts
import { type CustomMutationOptions } from 'tanstack-cacher';

import { useCustomMutation } from '~/packages/core';

import SettingsQueryKeys from '~/app/settings/shared/constants/SettingsQueryKeys';

import RolesRepo from '../repository/Roles.repo';

const useCreateRole = (options?: CustomMutationOptions<CreateRoleDto, Error, CreateRoleDto>) =>
  useCustomMutation({
    isNotify: true,
    mutationKey: [SettingsQueryKeys.CREATE_ROLE],
    mutationFn: RolesRepo.createRole,
    ...options,
  });

export default useCreateRole;
```

For mutations that take an ID, wrap `mutationFn` in a lambda:

```typescript
mutationFn: (dto: EditRoleDto) => RolesRepo.editRole(id, dto),
```

**Model** — response types use `AsyncModel<T>` / `PaginationResponseModel<T>`:

```typescript
// models/RolesList.model.ts
import type AsyncModel from '~/app/_shared/models/Async.model';
import type PaginationResponseModel from '~/app/_shared/models/PaginationResponse.model';

export interface RolesListType {
  id: number;
  name: string;
  createdAt: string;
}
export type RolesListResponse = PaginationResponseModel<RolesListType>;
export type RoleDetailsResponse = AsyncModel<RoleDetailsType>;

// models/CreateRole.model.ts
export interface CreateRoleDto {
  name: string;
}
```

**Zod schema** — in `validations/`, export schema + `FormData` type:

```typescript
// validations/createRole.schema.ts
import z from 'zod';

const errorMessage = 'Please enter a role name';

export const createRoleSchema = z.object({
  name: z.string({ error: errorMessage }).nonempty({ error: errorMessage }),
});

export type CreateRoleFormData = z.infer<typeof createRoleSchema>;
```

## Rules

- Endpoint file lives next to its service in `api/services/[Module].endpoint.ts` — no separate `api/endpoints/` folder
- Service extends `ClientService` — never use raw `fetch` or axios
- Repository is a plain object, not a class
- Use `buildListQuery` in repo for list endpoints
- Mutations use `useCustomMutation` from `~/packages/core`, always with `isNotify: true`
- Query keys come from a shared `[Module]QueryKeys` constants file
- Destructuring a query/mutation hook's result always aliases generic fields (`data`, `isFetching`, `isError`, `isSuccess`, `isLoading`) to an entity-specific name — see `general.md`
- Zod schemas live in `validations/` — never inline in components
- One DTO per model file; response types wrap domain types with `AsyncModel<T>` or `PaginationResponseModel<T>`
