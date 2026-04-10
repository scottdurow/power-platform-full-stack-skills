# Error Handling Pattern for IoC Service Layer

## Contents

- [Typed Error Structure](#typed-error-structure)
- [Service Implementation Error Handling](#service-implementation-error-handling)
- [React Query Error Integration](#react-query-error-integration)
- [Error Boundary for Unhandled Errors](#error-boundary-for-unhandled-errors)
- [Toast Notifications for Mutation Errors](#toast-notifications-for-mutation-errors)
- [Error Handling Decision Matrix](#error-handling-decision-matrix)
Consistent error handling across all service implementations — in-memory, Dataverse, Azure SQL, and Power Pages Web API.

## Typed Error Structure

Define a common error type that all service methods use:

```typescript
// src/services/errors.ts

/** Standardized error for all service operations */
export class ServiceError extends Error {
  constructor(
    message: string,
    public readonly code: ServiceErrorCode,
    public readonly statusCode?: number,
    public readonly details?: Record<string, unknown>
  ) {
    super(message);
    this.name = "ServiceError";
  }
}

export type ServiceErrorCode =
  | "NOT_FOUND"
  | "VALIDATION_ERROR"
  | "PERMISSION_DENIED"
  | "CONFLICT"
  | "NETWORK_ERROR"
  | "RATE_LIMITED"
  | "SERVER_ERROR"
  | "UNKNOWN";

/** Parse backend-specific errors into ServiceError */
export function toServiceError(error: unknown): ServiceError {
  if (error instanceof ServiceError) return error;

  // Dataverse OData errors
  if (isODataError(error)) {
    const odata = (error as any).response?.data?.error;
    return new ServiceError(
      odata?.message ?? "Dataverse error",
      mapODataCode(odata?.code),
      (error as any).response?.status
    );
  }

  // Fetch/network errors
  if (error instanceof TypeError && error.message.includes("fetch")) {
    return new ServiceError("Network error — check your connection", "NETWORK_ERROR");
  }

  // HTTP response errors
  if (error instanceof Response || (error as any)?.status) {
    const status = (error as any).status;
    return new ServiceError(
      `HTTP ${status}`,
      mapHttpStatus(status),
      status
    );
  }

  // Generic fallback
  return new ServiceError(
    error instanceof Error ? error.message : String(error),
    "UNKNOWN"
  );
}

function isODataError(error: unknown): boolean {
  return !!(error as any)?.response?.data?.error;
}

function mapODataCode(code?: string): ServiceErrorCode {
  if (!code) return "SERVER_ERROR";
  if (code === "0x80040217") return "NOT_FOUND";
  if (code === "0x80048306") return "PERMISSION_DENIED";
  if (code === "0x80060892") return "VALIDATION_ERROR";
  return "SERVER_ERROR";
}

function mapHttpStatus(status: number): ServiceErrorCode {
  if (status === 401 || status === 403) return "PERMISSION_DENIED";
  if (status === 404) return "NOT_FOUND";
  if (status === 409) return "CONFLICT";
  if (status === 422) return "VALIDATION_ERROR";
  if (status === 429) return "RATE_LIMITED";
  if (status >= 500) return "SERVER_ERROR";
  return "UNKNOWN";
}
```

## Service Implementation Error Handling

### In-Memory (throw ServiceError directly)

```typescript
// In-memory services throw clean errors for testing error handling flows
async getById(id: string): Promise<Project | null> {
  const item = this.data.find(p => p.id === id);
  return item ?? null;  // Return null, don't throw — let caller decide
}

async update(id: string, changes: Partial<Project>): Promise<void> {
  const index = this.data.findIndex(p => p.id === id);
  if (index === -1) {
    throw new ServiceError(`Project ${id} not found`, "NOT_FOUND");
  }
  this.data[index] = { ...this.data[index], ...changes, modifiedOn: new Date() };
}
```

### Real Service (catch and wrap backend errors)

```typescript
import { ServiceError, toServiceError } from "../../services/errors";

async getAll(options?: QueryOptions): Promise<Project[]> {
  try {
    const response = await ProjectService.getAll({
      select: ["cnt_projectname", "cnt_status"],
      filter: options?.filter,
      top: options?.top,
    });
    return response.map(mapToProject);
  } catch (error) {
    throw toServiceError(error);
  }
}
```

## React Query Error Integration

### Global Error Handler

```typescript
// src/App.tsx or src/providers/QueryProvider.tsx
import { QueryClient } from "@tanstack/react-query";
import { ServiceError } from "./services/errors";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => {
        // Don't retry permission or validation errors
        if (error instanceof ServiceError) {
          if (["PERMISSION_DENIED", "VALIDATION_ERROR", "NOT_FOUND"].includes(error.code)) {
            return false;
          }
        }
        return failureCount < 3;
      },
    },
    mutations: {
      onError: (error) => {
        // Global mutation error handling — show toast
        if (error instanceof ServiceError) {
          showErrorToast(error);
        }
      },
    },
  },
});
```

### Per-Hook Error Handling

```typescript
// src/features/projects/hooks/useProjects.ts
export function useCreateProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dto: CreateProjectDto) =>
      getService("projects").create(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: projectKeys.lists() });
    },
    onError: (error: ServiceError) => {
      // Hook-specific error handling for validation
      if (error.code === "VALIDATION_ERROR") {
        // Return error details for form field highlighting
        return;
      }
      // Other errors handled by global handler
    },
  });
}
```

### Component Error Display

```tsx
// Using React Query's error state in components
function ProjectList() {
  const { data, isLoading, error } = useProjects();

  if (isLoading) return <Spinner label="Loading projects..." />;

  if (error) {
    const serviceError = error instanceof ServiceError ? error : null;
    return (
      <MessageBar intent="error">
        <MessageBarBody>
          {serviceError?.code === "PERMISSION_DENIED"
            ? "You don't have permission to view projects."
            : serviceError?.code === "NETWORK_ERROR"
            ? "Unable to connect. Check your network and try again."
            : `Error loading projects: ${error.message}`}
        </MessageBarBody>
        <MessageBarActions>
          <Button onClick={() => queryClient.invalidateQueries({ queryKey: projectKeys.all })}>
            Retry
          </Button>
        </MessageBarActions>
      </MessageBar>
    );
  }

  if (!data?.length) return <EmptyState entity="projects" />;

  return <ProjectTable data={data} />;
}
```

## Error Boundary for Unhandled Errors

```tsx
// src/components/ErrorBoundary.tsx
import { Component, type ReactNode } from "react";
import { MessageBar, MessageBarBody, Button } from "@fluentui/react-components";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        this.props.fallback ?? (
          <MessageBar intent="error">
            <MessageBarBody>
              Something went wrong: {this.state.error.message}
            </MessageBarBody>
            <MessageBarActions>
              <Button onClick={() => this.setState({ error: null })}>Try Again</Button>
            </MessageBarActions>
          </MessageBar>
        )
      );
    }
    return this.props.children;
  }
}
```

## Toast Notifications for Mutation Errors

```typescript
// src/utils/errorToast.ts
import { ServiceError } from "../services/errors";

export function showErrorToast(error: ServiceError, dispatchToast: Function) {
  const messages: Record<string, string> = {
    NOT_FOUND: "The record was not found. It may have been deleted.",
    PERMISSION_DENIED: "You don't have permission to perform this action.",
    VALIDATION_ERROR: "The data you entered is invalid. Please check and try again.",
    CONFLICT: "This record was modified by someone else. Please refresh and try again.",
    NETWORK_ERROR: "Unable to connect to the server. Check your network.",
    RATE_LIMITED: "Too many requests. Please wait a moment and try again.",
    SERVER_ERROR: "A server error occurred. Please try again later.",
  };

  dispatchToast(
    messages[error.code] ?? error.message,
    { intent: "error" }
  );
}
```

## Error Handling Decision Matrix

| Error Code | Retry? | User Message | Action |
|---|---|---|---|
| `NOT_FOUND` | No | "Record not found" | Navigate away or show empty state |
| `VALIDATION_ERROR` | No | Show field-level errors | Highlight invalid fields |
| `PERMISSION_DENIED` | No | "No permission" | Show access denied UI |
| `CONFLICT` | No | "Modified by someone else" | Offer refresh |
| `NETWORK_ERROR` | Yes (3x) | "Connection lost" | Show retry button |
| `RATE_LIMITED` | Yes (backoff) | "Too many requests" | Auto-retry with delay |
| `SERVER_ERROR` | Yes (3x) | "Server error" | Show retry button |
| `UNKNOWN` | Yes (1x) | Show raw message | Log for debugging |
