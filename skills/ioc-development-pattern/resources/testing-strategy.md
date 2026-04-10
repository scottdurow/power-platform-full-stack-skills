# Testing Strategy for IoC Service Layer

## Contents

- [Unit Testing Services](#unit-testing-services)
- [Testing React Query Hooks](#testing-react-query-hooks)
- [Service Registry Test Isolation](#service-registry-test-isolation)
- [Vitest Configuration](#vitest-configuration)
- [What to Test vs What to Skip](#what-to-test-vs-what-to-skip)
The IoC pattern gives you testable code for free. In-memory services ARE your test fixtures.

## Unit Testing Services

### Testing In-Memory Implementations

In-memory services are already test-ready — they're fast, deterministic, and stateless (per instance):

```typescript
// src/features/projects/__tests__/InMemoryProjectService.test.ts
import { describe, it, expect, beforeEach } from "vitest";
import { InMemoryProjectService } from "../services/InMemoryProjectService";
import type { CreateProjectDto } from "../models/Project";

describe("InMemoryProjectService", () => {
  let service: InMemoryProjectService;

  beforeEach(() => {
    // Fresh instance = fresh state — no test pollution
    service = new InMemoryProjectService();
  });

  it("returns seeded data on getAll", async () => {
    const projects = await service.getAll();
    expect(projects.length).toBeGreaterThan(0);
  });

  it("creates a new record", async () => {
    const dto: CreateProjectDto = {
      name: "Test Project",
      status: "Active",
    };
    const created = await service.create(dto);

    expect(created.id).toBeDefined();
    expect(created.name).toBe("Test Project");
    expect(created.status).toBe("Active");
  });

  it("updates an existing record", async () => {
    const projects = await service.getAll();
    const first = projects[0];

    await service.update(first.id, { name: "Updated Name" });
    const updated = await service.getById(first.id);

    expect(updated?.name).toBe("Updated Name");
  });

  it("deletes a record", async () => {
    const projects = await service.getAll();
    const first = projects[0];

    await service.delete(first.id);
    const deleted = await service.getById(first.id);

    expect(deleted).toBeNull();
  });

  it("returns null for non-existent ID", async () => {
    const result = await service.getById("non-existent-id");
    expect(result).toBeNull();
  });

  it("filters by status", async () => {
    const active = await service.getAll({ filter: "Active" });
    expect(active.every((p) => p.status === "Active")).toBe(true);
  });
});
```

### Testing Real Implementations

Real service implementations (Dataverse, Azure SQL, Web API) need different testing approaches:

```typescript
// src/features/projects/__tests__/DataverseProjectService.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";
import { DataverseProjectService } from "../services/DataverseProjectService";

// Mock the generated Dataverse service
vi.mock("../../../generated/services/ProjectService", () => ({
  ProjectService: {
    getAll: vi.fn(),
    get: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

import { ProjectService } from "../../../generated/services/ProjectService";

describe("DataverseProjectService", () => {
  let service: DataverseProjectService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new DataverseProjectService();
  });

  it("maps Dataverse response to domain model", async () => {
    // Arrange — mock raw Dataverse shape
    vi.mocked(ProjectService.getAll).mockResolvedValue([
      {
        cnt_projectid: "abc-123",
        cnt_projectname: "My Project",
        cnt_status: 100000001,
        "cnt_status@OData.Community.Display.V1.FormattedValue": "In Progress",
        createdon: "2024-01-15T10:00:00Z",
        modifiedon: "2024-01-20T14:30:00Z",
      },
    ]);

    // Act
    const projects = await service.getAll();

    // Assert — clean domain model
    expect(projects[0]).toEqual({
      id: "abc-123",
      name: "My Project",
      status: "In Progress",
      createdOn: expect.any(Date),
      modifiedOn: expect.any(Date),
    });
  });

  it("excludes system-managed fields on create", async () => {
    vi.mocked(ProjectService.create).mockResolvedValue({ cnt_projectid: "new-id" });

    await service.create({ name: "New Project", status: "Active" });

    // Verify no system fields sent
    const payload = vi.mocked(ProjectService.create).mock.calls[0][0];
    expect(payload).not.toHaveProperty("ownerid");
    expect(payload).not.toHaveProperty("createdon");
    expect(payload).not.toHaveProperty("statecode");
  });
});
```

## Testing React Query Hooks

Test hooks using `@tanstack/react-query`'s test utilities:

```typescript
// src/features/projects/__tests__/useProjects.test.tsx
import { describe, it, expect, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useProjects, useCreateProject } from "../hooks/useProjects";
import { ServiceRegistry } from "../../../services/serviceRegistry";
import { InMemoryProjectService } from "../services/InMemoryProjectService";

// Use in-memory service for hook tests — no mocking needed!
beforeEach(() => {
  ServiceRegistry.register("projects", new InMemoryProjectService());
});

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

describe("useProjects", () => {
  it("fetches project list", async () => {
    const { result } = renderHook(() => useProjects(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.length).toBeGreaterThan(0);
  });
});

describe("useCreateProject", () => {
  it("creates and invalidates cache", async () => {
    const { result } = renderHook(() => useCreateProject(), {
      wrapper: createWrapper(),
    });

    result.current.mutate({ name: "New Project", status: "Active" });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});
```

## Service Registry Test Isolation

The singleton service registry can cause test pollution. Use this pattern to ensure isolation:

```typescript
// src/services/serviceRegistry.ts — with reset support

const services: Record<string, unknown> = {};

export const ServiceRegistry = {
  register<T>(name: string, service: T): void {
    services[name] = service;
  },
  get<T>(name: string): T {
    const service = services[name];
    if (!service) throw new Error(`Service '${name}' not registered`);
    return service as T;
  },
  /** Reset all registrations — use in test setup only */
  _resetForTesting(): void {
    for (const key of Object.keys(services)) {
      delete services[key];
    }
  },
};
```

```typescript
// In test setup (vitest.setup.ts or beforeEach)
import { ServiceRegistry } from "./services/serviceRegistry";

beforeEach(() => {
  ServiceRegistry._resetForTesting();
  // Register fresh in-memory services
  ServiceRegistry.register("projects", new InMemoryProjectService());
  ServiceRegistry.register("tasks", new InMemoryTaskService());
});
```

## Vitest Configuration

```typescript
// vitest.config.ts
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      include: ["src/features/**/services/**", "src/features/**/hooks/**"],
    },
  },
});
```

## What to Test vs What to Skip

| Layer | Test? | How |
|---|---|---|
| In-memory services | ✅ Yes | Direct unit tests — validates seed data and CRUD logic |
| Real service implementations | ✅ Yes | Mock the underlying SDK/fetch, test mapping logic |
| React Query hooks | ✅ Yes | Use in-memory services (no mocks needed!) |
| UI components | ⚠️ Selective | Test complex interaction logic; skip pure display |
| Service registry | ✅ Yes | Test registration, retrieval, missing service errors |
| Domain model types | ❌ No | TypeScript compiler validates these |
