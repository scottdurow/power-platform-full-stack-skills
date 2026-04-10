# React Query (TanStack Query) Integration

Complete React Query hook patterns for the IoC service layer — query key factory,
query hooks, mutation hooks with cache invalidation, optimistic updates, and component usage.

## Query Key Factory

Use a hierarchical query key factory for precise cache invalidation:

```typescript
// src/features/projects/hooks/useProjects.ts
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getService } from "../../../services/serviceRegistry";
import type { CreateProjectDto, UpdateProjectDto, ProjectFilters } from "../models/Project";

/** Query key factory — hierarchical keys enable precise cache invalidation */
const projectKeys = {
  all:     ["projects"] as const,
  lists:   () => [...projectKeys.all, "list"] as const,
  list:    (filters?: ProjectFilters) => [...projectKeys.lists(), filters] as const,
  details: () => [...projectKeys.all, "detail"] as const,
  detail:  (id: string) => [...projectKeys.details(), id] as const,
};
```

**Why hierarchical keys?**

- `invalidateQueries({ queryKey: projectKeys.lists() })` invalidates ALL list queries regardless of filters
- `invalidateQueries({ queryKey: projectKeys.detail(id) })` invalidates only one detail cache
- `invalidateQueries({ queryKey: projectKeys.all })` invalidates everything for this feature

## Query Hooks

```typescript
const projectService = getService("projects");

/** Fetch list of projects */
export const useProjects = (filters?: ProjectFilters) => {
  return useQuery({
    queryKey: projectKeys.list(filters),
    queryFn: () => projectService.getAll(filters ? { filter: filters.search } : undefined),
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
};

/** Fetch single project by ID — only runs when id is truthy */
export const useProjectById = (id: string) => {
  return useQuery({
    queryKey: projectKeys.detail(id),
    queryFn: () => projectService.getById(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
};
```

## Mutation Hooks with Cache Invalidation

Every mutation MUST provide user feedback via the Zustand notification store.
Import it in your hooks file:

```typescript
import { useNotificationStore } from "../../shared/stores/notificationStore";
```

> **Rule:** Every `onSuccess` must enqueue a success notification. Every `onError` must
> enqueue an error notification with the error message. Silent mutations are bugs —
> users need to know their action succeeded or failed.

```typescript
/** Create a new project — invalidates all list caches on success */
export const useCreateProject = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateProjectDto) =>
      projectService.create(dto as Omit<Project, "id">),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: projectKeys.lists() });
      // Notify the user — uses Zustand store so it works from anywhere
      useNotificationStore.getState().enqueue({
        title: "Project created",
        intent: "success",
      });
    },
    onError: (error) => {
      console.error("Failed to create:", error);
      useNotificationStore.getState().enqueue({
        title: "Failed to create project",
        body: error instanceof Error ? error.message : "Unknown error",
        intent: "error",
      });
    },
  });
};

/** Update a project — invalidates both list and detail caches */
export const useUpdateProject = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateProjectDto }) =>
      projectService.update(id, dto),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: projectKeys.lists() });
      queryClient.invalidateQueries({ queryKey: projectKeys.detail(variables.id) });
      useNotificationStore.getState().enqueue({
        title: "Project updated",
        intent: "success",
      });
    },
    onError: (error) => {
      useNotificationStore.getState().enqueue({
        title: "Failed to update project",
        body: error instanceof Error ? error.message : "Unknown error",
        intent: "error",
      });
    },
  });
};

/** Delete a project — invalidates lists and removes detail from cache */
export const useDeleteProject = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => projectService.delete(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: projectKeys.lists() });
      queryClient.removeQueries({ queryKey: projectKeys.detail(id) });
      useNotificationStore.getState().enqueue({
        title: "Project deleted",
        intent: "success",
      });
    },
    onError: (error) => {
      useNotificationStore.getState().enqueue({
        title: "Failed to delete project",
        body: error instanceof Error ? error.message : "Unknown error",
        intent: "error",
      });
    },
  });
};
```

## Optimistic Updates (Advanced)

For instant UI feedback before the server confirms:

```typescript
export const useUpdateProjectOptimistic = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateProjectDto }) =>
      projectService.update(id, dto),

    onMutate: async ({ id, dto }) => {
      await queryClient.cancelQueries({ queryKey: projectKeys.detail(id) });
      const previous = queryClient.getQueryData(projectKeys.detail(id));
      queryClient.setQueryData(projectKeys.detail(id), (old: any) =>
        old ? { ...old, ...dto } : old
      );
      return { previous, id };
    },

    onError: (_err, _vars, context) => {
      // Rollback on error
      if (context?.previous) {
        queryClient.setQueryData(projectKeys.detail(context.id), context.previous);
      }
    },

    onSettled: (_, __, variables) => {
      // Always refetch to ensure consistency
      queryClient.invalidateQueries({ queryKey: projectKeys.detail(variables.id) });
      queryClient.invalidateQueries({ queryKey: projectKeys.lists() });
    },
  });
};
```

## Paged Query Hooks

For list screens with server-side pagination, sorting, and filtering:

```typescript
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import type { PagedResult } from "../models/types";

/** Query key includes ALL pagination/sort/filter params */
const projectKeys = {
  all:     ["projects"] as const,
  lists:   () => [...projectKeys.all, "list"] as const,
  list:    (page: number, pageSize: number, sortCol: string, sortDir: "asc" | "desc", search?: string) =>
    [...projectKeys.lists(), { page, pageSize, sortCol, sortDir, search }] as const,
  // ... detail keys unchanged
};

/** Paged list hook — keeps previous data visible during page transitions */
export const useProjects = (
  page: number,
  pageSize: number,
  sortColumn: string,
  sortDirection: "asc" | "desc",
  search?: string,
) => {
  const service = useServices().propertyService; // or getService("projects")
  return useQuery<PagedResult<Project>>({
    queryKey: projectKeys.list(page, pageSize, sortColumn, sortDirection, search),
    queryFn: () => service.getAll(page, pageSize, sortColumn, sortDirection, search),
    placeholderData: keepPreviousData,  // ← keeps stale data visible during page/sort transitions
    staleTime: 30_000,
  });
};
```

**Rules:**

- **`placeholderData: keepPreviousData`** — prevents the grid from showing a loading spinner on every page/sort change.
  Import `keepPreviousData` from `@tanstack/react-query`. This is the React Query v5 API (replaces the old `keepPreviousData: true` option from v4).
- **Every pagination/sort/filter param must be in the query key** — React Query uses the key to determine when to refetch.
  If you omit `sortColumn` from the key, changing sort order won't trigger a new fetch.
- **`PagedResult<T>`** must include `totalCount` so the Pagination component knows total pages.
  See `ioc-development-pattern` skill → "Sort Map Contract" for the full `PagedResult` shape.
- **Use `isFetching` for background loading indicators** — `isLoading` is only true on the first fetch.
  After the first load, `isFetching` tells you a background refetch is in progress (e.g., page change).
  });
};

```

## Using Query Hooks in Components

Components consume data through hooks — never call services directly:

```tsx
import { useProjects } from "../hooks/useProjects";

export const ProjectList = () => {
  const { data: projects, isLoading, error } = useProjects();

  if (isLoading) return <div>Loading...</div>;
  if (error) return <div>Failed to load projects</div>;
  if (!projects?.length) return <div>No projects found</div>;

  return (
    <ul>
      {projects.map((p) => (
        <li key={p.id}>{p.name} — {p.status}</li>
      ))}
    </ul>
  );
};
```
