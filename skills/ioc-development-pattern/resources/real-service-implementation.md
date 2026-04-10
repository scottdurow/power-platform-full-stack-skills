# Real Service Implementation

Complete reference implementation of `RealProjectService` — connects to a real backend
(Dataverse, Azure SQL, Power Pages Web API) through the IoC service interface.

## Service Class

```typescript
// src/services/real/RealProjectService.ts

import type { IProjectService, Project, QueryOptions } from "../interfaces";
import type { CreateProjectDto, UpdateProjectDto } from "../../features/projects/models/Project";
// Import the platform-specific generated service or API client
// e.g., DataverseService, AzureSqlService, PowerPagesApiClient

export class RealProjectService implements IProjectService {
  async getAll(options?: QueryOptions): Promise<Project[]> {
    try {
      const result = await GeneratedProjectsService.getAll({
        select: ["projectid", "name", "description", "status", "startdate", "budget", "createdon", "modifiedon"],
        filter: options?.filter,
        orderBy: options?.orderBy ?? "createdon desc",
        top: options?.top,
      });
      return (result.data ?? []).map(this.toDomainModel);
    } catch (error) {
      console.error("Failed to fetch projects:", error);
      throw new Error("Unable to load projects. Please try again.");
    }
  }

  async getById(id: string): Promise<Project | null> {
    try {
      const result = await GeneratedProjectsService.get(id);
      return this.toDomainModel(result.data);
    } catch (error) {
      console.error("Failed to fetch project:", error);
      throw new Error("Unable to load project. Please try again.");
    }
  }

  async create(entity: Omit<Project, "id">): Promise<Project> {
    try {
      const dto = entity as unknown as CreateProjectDto;
      if (!dto.name?.trim()) {
        throw new Error("Name is required");
      }

      const payload = {
        name: dto.name.trim(),
        description: dto.description?.trim() ?? null,
        status: dto.status ?? "Active",
        startdate: dto.startDate?.toISOString() ?? null,
        budget: dto.budget ?? 0,
        // ❌ NEVER include: id, ownerid, statecode, createdon, modifiedon
      };

      const result = await GeneratedProjectsService.create(payload as any);
      return this.toDomainModel(result.data);
    } catch (error) {
      console.error("Failed to create project:", error);
      throw new Error("Unable to create project. Please try again.");
    }
  }

  async update(id: string, changes: Partial<Project>): Promise<void> {
    try {
      const updates: Partial<any> = {};

      // Only send fields that actually changed
      if (changes.name !== undefined) updates.name = changes.name.trim();
      if (changes.description !== undefined) updates.description = changes.description;
      if (changes.status !== undefined) updates.status = changes.status;
      if (changes.startDate !== undefined) updates.startdate = changes.startDate?.toISOString() ?? null;
      if (changes.budget !== undefined) updates.budget = changes.budget;

      if (Object.keys(updates).length === 0) return;

      await GeneratedProjectsService.update(id, updates);
    } catch (error) {
      console.error("Failed to update project:", error);
      throw new Error("Unable to update project. Please try again.");
    }
  }

  async delete(id: string): Promise<void> {
    try {
      await GeneratedProjectsService.delete(id);
    } catch (error) {
      console.error("Failed to delete project:", error);
      throw new Error("Unable to delete project. Please try again.");
    }
  }

  async getByStatus(status: Project["status"]): Promise<Project[]> {
    return this.getAll({ filter: `status eq '${status}'` });
  }

  /** Transform API response → domain model */
  private toDomainModel(record: any): Project {
    return {
      id: record.projectid,
      name: record.name,
      description: record.description ?? null,
      status: record.status ?? "Active",
      startDate: record.startdate ? new Date(record.startdate) : new Date(),
      budget: record.budget ?? 0,
      createdOn: new Date(record.createdon),
      modifiedOn: new Date(record.modifiedon),
    };
  }
}
```

## Key Implementation Principles

- **`toDomainModel()`** normalizes API quirks — force booleans with `!!`, parse date strings to `Date`, provide defaults for nulls
- **Create payloads** include ONLY user-controlled fields — never IDs, ownership, state codes, or timestamps
- **Update payloads** include ONLY fields that changed — sending unchanged fields can corrupt audit logs in systems like Dataverse
- **Error handling** wraps every method — `console.error()` the raw error for debugging, `throw new Error()` with a user-friendly message
- **Validation** happens in the service (required fields, trimming) — components should not validate API constraints

## Graceful Degradation for Non-Critical Operations

```typescript
try {
  return await getUserPhoto(userId);
} catch (error) {
  console.warn("Photo not available:", error);
  return null; // Don't fail the entire operation
}
```
