# In-Memory Service Implementation

Full reference implementation of `InMemoryProjectService` — array-backed, zero-dependency
service for local development and testing.

## Sort Map Pattern (SORT_FIELDS)

In-memory services need a sort map that translates DataGrid column IDs to accessor functions.
This is the in-memory counterpart of the Dataverse service's OData `$orderby` column map.

> See `ioc-development-pattern` skill → "Sort Map Contract" for the full interface and Dataverse side.

> **⚠️ Do NOT use a generic `sortByField(items, fieldName, direction)` utility that accesses
> properties by string key with bracket notation (e.g., `item[field]`). This is fragile —
> it skips type checking, doesn't handle nested/computed values, treats all values as the same
> type, and produces wrong sort order for numbers, dates, and nulls. Use the typed accessor
> map pattern below instead.**

```typescript
/** Sort map — keys match DataGrid columnId values exactly */
const SORT_FIELDS: Record<string, (item: Project) => string | number> = {
  name:      (p) => p.name.toLowerCase(),
  status:    (p) => p.status.toLowerCase(),
  startDate: (p) => p.startDate,
  budget:    (p) => p.budget,
};
```

**Rules:**

- Keys **must** match the `columnId` values used in the DataGrid component — this is the contract.
- String accessors should call `.toLowerCase()` for case-insensitive sorting.
- Date strings in ISO format (`YYYY-MM-DD`) sort correctly as strings.
- If a column isn't sortable, omit it from the map.
- **Null handling:** Accessor functions should return a sensible default for null/undefined values
  (e.g., `(p) => p.name?.toLowerCase() ?? ""`). Nulls sorted as empty strings appear first in
  ascending order. If you need nulls-last behavior, return `"\uffff"` for ascending or `""` for descending.
- **Numeric vs string:** The sort function below uses `typeof` to choose `localeCompare` vs numeric subtraction.
  Never compare numbers with `localeCompare` or strings with subtraction.

## Full Implementation

```typescript
// src/services/in-memory/InMemoryProjectService.ts

import type { IProjectService, Project, QueryOptions } from "../interfaces";

export class InMemoryProjectService implements IProjectService {
  private projects: Project[] = [
    { id: "1", name: "Website Redesign", status: "Active", startDate: "2026-01-15", budget: 50000 },
    { id: "2", name: "Mobile App", status: "On Hold", startDate: "2026-03-01", budget: 120000 },
    { id: "3", name: "Data Migration", status: "Completed", startDate: "2025-06-01", budget: 30000 },
    { id: "4", name: "API Gateway", status: "Active", startDate: "2026-02-01", budget: 75000 },
  ];

  private nextId = 5;

  async getAll(
    page: number,
    pageSize: number,
    sortColumn: string,
    sortDirection: "asc" | "desc",
    search?: string,
  ): Promise<PagedResult<Project>> {
    let result = [...this.projects];

    // 1. Filter (client-side substring match for dev — real backend uses OData/SQL)
    if (search) {
      const q = search.toLowerCase();
      result = result.filter((p) =>
        Object.values(p).some((v) => String(v).toLowerCase().includes(q))
      );
    }

    // 2. Sort using SORT_FIELDS map
    const accessor = SORT_FIELDS[sortColumn];
    if (accessor) {
      result.sort((a, b) => {
        const va = accessor(a);
        const vb = accessor(b);
        const cmp = typeof va === "number" && typeof vb === "number"
          ? va - vb
          : String(va).localeCompare(String(vb));
        return sortDirection === "desc" ? -cmp : cmp;
      });
    }

    // 3. Paginate (slice AFTER sort)
    const totalCount = result.length;
    const start = (page - 1) * pageSize;
    const items = result.slice(start, start + pageSize);

    return { items, totalCount };
  }

  async getById(id: string): Promise<Project | null> {
    return this.projects.find((p) => p.id === id) ?? null;
  }

  async create(entity: Omit<Project, "id">): Promise<Project> {
    const newProject: Project = { ...entity, id: String(this.nextId++) };
    this.projects.push(newProject);
    return newProject;
  }

  async update(id: string, changes: Partial<Project>): Promise<void> {
    const index = this.projects.findIndex((p) => p.id === id);
    if (index === -1) throw new Error(`Project ${id} not found`);
    this.projects[index] = { ...this.projects[index], ...changes };
  }

  async delete(id: string): Promise<void> {
    this.projects = this.projects.filter((p) => p.id !== id);
  }

  async getByStatus(status: Project["status"]): Promise<Project[]> {
    return this.projects.filter((p) => p.status === status);
  }
}
```
