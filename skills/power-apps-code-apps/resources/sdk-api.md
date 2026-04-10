# `@microsoft/power-apps` SDK — Technical Reference

## Contents

- [Package Entry Points](#package-entry-points)
- [Core Interfaces](#core-interfaces)
- [Application Context API — `@microsoft/power-apps/app`](#application-context-api--microsoftpower-appsapp)
- [Auto-Generated Data Services](#auto-generated-data-services)
- [CRUD Operation Examples](#crud-operation-examples)
- [OData Query Filter Syntax](#odata-query-filter-syntax)
- [Common Pitfalls & Correct Approaches](#common-pitfalls--correct-approaches)
- [Build Tooling — Vite Plugin](#build-tooling--vite-plugin)
- [Internal SDK Dependencies](#internal-sdk-dependencies)

> **Package:** `@microsoft/power-apps` v1.0.3  
> **Installation:** `npm install @microsoft/power-apps`  
> The SDK provides a typed, host-authenticated interface for building Power Apps Code Apps. Authentication is managed by the Power Apps host — no MSAL or manual token handling is required.

---

## Package Entry Points

The SDK is organized into sub-path imports. Each module exposes a focused surface area:

```typescript
// Application context and configuration
import { getContext, setConfig } from "@microsoft/power-apps/app";

// Data access types and interfaces
import { /* data types */ } from "@microsoft/power-apps/data";

// Telemetry forwarding
import { /* telemetry types */ } from "@microsoft/power-apps/telemetry";

// Dataverse metadata access
import { /* metadata */ } from "@microsoft/power-apps/data/metadata/dataverse";

// Query executors
import { /* executors */ } from "@microsoft/power-apps/data/executors";
```

---

## Core Interfaces

This section consolidates every interface exposed by the SDK into a single reference.

### Context Interfaces

The `getContext()` function resolves with an `IContext` object carrying three nested properties:

```typescript
interface IContext {
  app: IAppContext;
  user: IUserContext;
  host: IHostContext;
}
```

#### IAppContext

| Property | Type | Description |
|----------|------|-------------|
| `appId` | `string` | Unique identifier for the application |
| `environmentId` | `string` | Power Platform environment identifier |
| `queryParams` | `Record<string, string>` | Key-value pairs from the URL query string |

#### IUserContext

| Property | Type | Description |
|----------|------|-------------|
| `fullName` | `string` | Display name of the authenticated user |
| `objectId` | `string` | Entra ID object identifier |
| `tenantId` | `string` | Entra ID tenant identifier |
| `userPrincipalName` | `string` | UPN, e.g. `user@contoso.com` |

#### IHostContext

| Property | Type | Description |
|----------|------|-------------|
| `sessionId` | `string` | Identifier for the active session |

### Configuration & Telemetry Interfaces

```typescript
interface IConfig {
  logger?: ILogger;
}

interface ILogger {
  logMetric?: (value: Metric) => void;
}
```

The SDK emits two built-in metric shapes:

**Session load summary:**

```typescript
type SessionLoadSummaryMetricData = {
  successfulAppLaunch: boolean;
  appLoadResult: 'optimal' | 'other';
  appLoadNonOptimalReason:
    | 'interactionRequired'
    | 'throttled'
    | 'screenNavigatedAway'
    | 'other';
  timeToAppInteractive: number;
};
```

**Network request telemetry:**

```typescript
type NetworkRequestMetricData = {
  url: string;
  method: string;
  duration: number;
  statusCode: number;
  responseSize: number;
};
```

### Query Options Interface — `IGetAllOptions`

Controls pagination, projection, filtering, and ordering for tabular queries:

```typescript
interface IGetAllOptions {
  maxPageSize?: number;    // Page size for server-side pagination
  select?: string[];       // Column projection, e.g. ["fullname","email"]
  filter?: string;         // OData $filter expression string
  orderBy?: string[];      // Sort clauses, e.g. ["fullname asc","createdon desc"]
  top?: number;            // Maximum total records to return
  skip?: number;           // Offset-based pagination (skip N records)
  skipToken?: string;      // Server-issued continuation token
}
```

### Operation Result Wrapper — `IOperationResult<T>`

Every service method returns its payload inside this envelope:

```typescript
interface IOperationResult<T> {
  success: boolean;                    // Indicates whether the call succeeded
  data: T;                             // Payload (single record or array)
  error: Error | undefined;            // Populated when success is false
  skipToken: string | undefined;       // Continuation token for next page
  count: number | undefined;           // Total record count when requested
}
```

### Dataverse Metadata — Request & Response

#### `GetEntityMetadataOptions`

```typescript
interface GetEntityMetadataOptions {
  metadata?: string[];       // Entity-level properties, e.g. ["Privileges","DisplayName","IsCustomizable"]
  schema?: {
    columns?: "all" | string[];   // "all" or specific column logical names
    oneToMany?: boolean;          // Include 1:N relationship metadata
    manyToOne?: boolean;          // Include N:1 (lookup) relationship metadata
    manyToMany?: boolean;         // Include N:N relationship metadata
  };
}
```

#### `EntityMetadata` (Response Shape)

The `getMetadata()` call returns `IOperationResult<Partial<EntityMetadata>>`. The `data` property contains whichever sections were requested via the options object:

```typescript
interface EntityMetadata {
  LogicalName: string;
  DisplayName: LocalizedLabel;
  EntitySetName: string;
  PrimaryIdAttribute: string;
  PrimaryNameAttribute: string;
  IsCustomizable: BooleanManagedProperty;
  Privileges: SecurityPrivilegeMetadata[];
  Attributes: AttributeMetadata[];
  OneToManyRelationships: OneToManyRelationshipMetadata[];
  ManyToOneRelationships: ManyToOneRelationshipMetadata[];
  ManyToManyRelationships: ManyToManyRelationshipMetadata[];
}
```

#### `AttributeMetadata`

Each entry in `Attributes` describes a single column:

```typescript
interface AttributeMetadata {
  LogicalName: string;
  DisplayName: LocalizedLabel;
  AttributeType: string;           // "String" | "Integer" | "DateTime" | "Lookup" | "Picklist" | ...
  RequiredLevel: ManagedProperty;   // "None" | "SystemRequired" | "ApplicationRequired"
  IsCustomAttribute: boolean;
  IsPrimaryId: boolean;
  IsPrimaryName: boolean;
  MaxLength?: number;               // Present on string-type columns
  MinValue?: number;                // Present on numeric-type columns
  MaxValue?: number;
  Format?: string;                  // e.g. "DateOnly", "DateAndTime", "Email", "Url"
}
```

#### Relationship Metadata

Relationship arrays share a common shape with direction-specific properties:

```typescript
interface OneToManyRelationshipMetadata {
  SchemaName: string;
  ReferencedEntity: string;        // Parent table logical name
  ReferencedAttribute: string;     // Parent primary key column
  ReferencingEntity: string;       // Child table logical name
  ReferencingAttribute: string;    // Child foreign key (lookup) column
  CascadeConfiguration: CascadeConfig;
}

interface ManyToOneRelationshipMetadata {
  SchemaName: string;
  ReferencedEntity: string;        // Target (lookup) table
  ReferencedAttribute: string;     // Target primary key
  ReferencingEntity: string;       // Current table
  ReferencingAttribute: string;    // Lookup column on current table
  CascadeConfiguration: CascadeConfig;
}

interface ManyToManyRelationshipMetadata {
  SchemaName: string;
  Entity1LogicalName: string;
  Entity2LogicalName: string;
  IntersectEntityName: string;     // Junction table logical name
}
```

---

## Application Context API — `@microsoft/power-apps/app`

### Retrieving Context — `getContext(): Promise<IContext>`

The application context is available immediately — no initialization step is needed. The function returns a `Promise`; callers must `await` the result.

```typescript
import { getContext } from "@microsoft/power-apps/app";

const appContext = await getContext();
console.log(`Authenticated as: ${appContext.user.fullName}`);
console.log(`Environment ID: ${appContext.app.environmentId}`);
console.log(`Session: ${appContext.host.sessionId}`);
```

### Configuring Telemetry — `setConfig(config: IConfig): void`

The `setConfig` function accepts an `IConfig` object. Its primary purpose is to wire telemetry forwarding to an external sink such as Application Insights.

```typescript
import { setConfig } from "@microsoft/power-apps/app";

setConfig({
  logger: {
    logMetric: (metric) => {
      appInsights.trackEvent(
        { name: metric.type },
        metric.data
      );
    },
  },
});
```

---

## Auto-Generated Data Services

Running `pac code add-data-source` scaffolds typed service and model files under the project's `generated/` directory:

```
generated/
  services/
    ContactService.ts
    AccountService.ts
  models/
    ContactModel.ts
    AccountModel.ts
```

### Tabular Service Operations

Every table-backed data source exposes these CRUD methods:

```typescript
// Insert a new record
async create(record: Partial<ContactModel>): Promise<ContactModel>

// Retrieve one record by its primary key
async get(id: string): Promise<ContactModel>

// Retrieve a filtered, paged collection
async getAll(options?: IGetAllOptions): Promise<ContactModel[]>

// Patch an existing record
async update(id: string, record: Partial<ContactModel>): Promise<void>

// Remove a record
async delete(id: string): Promise<void>
```

### Dataverse-Specific Operations

Dataverse-connected services inherit all tabular methods and additionally expose:

```typescript
async getMetadata(options?: GetEntityMetadataOptions): Promise<IOperationResult<Partial<EntityMetadata>>>
```

### Non-Tabular Connector Services

Connectors that are not table-based (for example, Office 365 Users) generate methods corresponding to the connector's available actions rather than CRUD operations:

```typescript
import { Office365UsersService } from './generated/services/Office365UsersService';
import type { User } from './generated/models/Office365UsersModel';

// Retrieve the signed-in user's profile
const profile = await Office365UsersService.MyProfile_V2(
  "id,displayName,jobTitle,userPrincipalName"
);

// Retrieve another user's photo by ID
const avatar = await Office365UsersService.UserPhoto_V2(targetUserId);
```

The generated service file for each connector lists all available method signatures — inspect it directly to discover the full surface.

---

## CRUD Operation Examples

**Retrieve all records (no filter):**

```typescript
import { ContactService } from "./generated/services/ContactService";

const contacts = await ContactService.getAll();
```

**Filtered query with column projection and sorting:**

```typescript
const filteredResult = await ContactService.getAll({
  select: ["fullname", "emailaddress1", "telephone1"],
  filter: "contains(fullname, 'Smith')",
  orderBy: ["fullname asc"],
  top: 25,
});
```

**Insert a record:**

```typescript
const created = await ContactService.create({
  fullname: "Jane Doe",
  emailaddress1: "jane@contoso.com",
});
```

**Patch a record field:**

```typescript
await ContactService.update(recordId, {
  telephone1: "+1-555-0100",
});
```

**Remove a record:**

```typescript
await ContactService.delete(recordId);
```

**Inspect the result envelope:**

```typescript
const queryResult = await ContactService.getAll({
  select: ["fullname", "emailaddress1"],
  top: 10,
});

if (queryResult.success) {
  const rows = queryResult.data; // ContactModel[]
  console.log(`Returned ${queryResult.count} records`);
} else {
  console.error("Query failed:", queryResult.error);
}
```

**Retrieve entity metadata:**

```typescript
const entityMeta = await AccountsService.getMetadata({
  metadata: ["Privileges", "DisplayName"],
  schema: {
    columns: ["fullname", "emailaddress1"],
    manyToOne: true,
  },
});
```

**Type-safe creation with Dataverse models:**

```typescript
const opResult = await AccountsService.create(
  payload as Omit<Accounts, 'accountid'>
);
```

---

## OData Query Filter Syntax

Code Apps use OData `$filter` expressions — **FetchXML is not supported**.

### Comparison Operators

| Operator | Meaning | Example Expression |
|----------|---------|-------------------|
| `eq` | Equal to | `"status eq 'Active'"` |
| `ne` | Not equal to | `"status ne 'Inactive'"` |
| `gt` | Greater than | `"revenue gt 1000000"` |
| `ge` | Greater than or equal | `"createdon ge 2024-01-01"` |
| `lt` | Less than | `"age lt 30"` |
| `le` | Less than or equal | `"modifiedon le 2024-12-31"` |

### Logical Operators

| Operator | Meaning | Example Expression |
|----------|---------|-------------------|
| `and` | Logical conjunction | `"status eq 'Active' and revenue gt 100"` |
| `or` | Logical disjunction | `"city eq 'Seattle' or city eq 'Portland'"` |
| `not` | Negation | `"not contains(name, 'test')"` |

### String Functions

| Function | Example Expression |
|----------|-------------------|
| `contains()` | `"contains(fullname, 'Smith')"` |
| `startswith()` | `"startswith(name, 'A')"` |
| `endswith()` | `"endswith(email, '@contoso.com')"` |

---

## Common Pitfalls & Correct Approaches

### Formatted Values vs. Raw Column Values

Formatted (display) values are presentation-layer strings, not actual OData columns. They cannot appear in a `select` clause.

**Do not** reference display-name fields in queries:

```typescript
// WRONG — pic_playername is a formatted display value, not a queryable column
const results = await GameScoreService.getAll({
  select: ["pic_score", "pic_playername"],
});
```

**Instead**, reference the underlying raw column:

```typescript
// CORRECT — _pic_player_value is the lookup GUID column
const results = await GameScoreService.getAll({
  select: ["pic_score", "_pic_player_value"],
});
```

Reference for common field-type mappings:

- **Lookup fields:** The display name (e.g. `pic_playername`) is not queryable. The raw GUID column follows the pattern `_pic_player_value`.
- **Choice fields:** The label text (e.g. `pic_difficultyname`) is not queryable. The raw integer value column is `pic_difficulty`.
- **DateTime fields:** The formatted string is accessed via `createdon@OData.Community.Display.V1.FormattedValue`. The queryable column is `createdon` (ISO 8601).

To obtain display names, resolve the related record in a separate query after retrieval, or use a Dataverse `$expand` equivalent if available.

### Numeric Type Casting

All fields on generated model classes are typed as `string`, regardless of the underlying Dataverse column type. Numeric comparisons and arithmetic require explicit conversion.

**Do not** compare model fields directly:

```typescript
// WRONG — string comparison: "9" > "10" evaluates to true
if (record.pic_score > record.pic_highscore) { /* ... */ }
```

**Instead**, cast with `Number()`:

```typescript
// CORRECT
if (Number(record.pic_score) > Number(record.pic_highscore)) { /* ... */ }
```

Apply `Number()` whenever a value is used in comparisons, arithmetic, or passed to an API expecting a numeric type.

### `import type` Under `verbatimModuleSyntax`

When `tsconfig.json` sets `"verbatimModuleSyntax": true` (common in modern TypeScript configurations), type-only imports must use the `import type` syntax.

**Do not** use value-import syntax for types:

```typescript
// WRONG — emits a runtime import that the bundler cannot tree-shake
import { IGetAllOptions } from "@microsoft/power-apps/data";
```

**Instead**, prefix with `type`:

```typescript
// CORRECT
import type { IGetAllOptions } from "@microsoft/power-apps/data";
import type { IContext } from "@microsoft/power-apps/app";
```

The rule of thumb: if the import is referenced only in type positions (annotations, generics) and never at runtime, use `import type`.

### Legacy API Migration Reference

The following patterns are obsolete or incorrect in Code Apps and must be replaced:

- **`initialize()` call** — The `initialize()` export was removed entirely in SDK v1.0. Data calls and context retrieval work immediately; no startup gate is needed. Any code referencing `initialize()` is outdated.
- **`context.webAPI.retrieveMultipleRecords()`** — Replace with `ContactService.getAll()`.
- **`Xrm.WebApi.retrieveRecord()`** — Replace with `ContactService.get(id)`.
- **`fetch("/api/data/v9.2/...")`** — Replace with the appropriate generated service method.
- **Importing `PublicClientApplication` from `@azure/msal-browser`** — Authentication is handled by the host; no MSAL integration is necessary.
- **FetchXML** — The SDK uses OData `$filter` syntax exclusively.
- **`context.parameters.myField`** — Application context is obtained through `getContext()`.
- **Selecting formatted values in queries** — Reference raw field names only (`_field_value` for lookups, `field` for choices).
- **Treating model fields as numbers** — Wrap with `Number(record.field)` for any numeric operation.
- **Creating placeholder columns in Maker Portal** — Prefer formula columns, plug-ins, or code-based computation.
- **Configuring rollup fields in Maker Portal** — Perform aggregation in code or via plug-ins.
- **`import { Type }` with `verbatimModuleSyntax` enabled** — Use `import type { Type }` for type-only imports.

---

## Build Tooling — Vite Plugin

The companion package `@microsoft/power-apps-vite` (^1.0.2) provides a Vite plugin that adapts the build output for Power Platform hosting and bridges the local dev server with the Power Apps runtime.

```typescript
// vite.config.ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { powerApps } from "@microsoft/power-apps-vite/plugin";

export default defineConfig({
  plugins: [react(), powerApps()],
});
```

The `powerApps()` plugin must appear **after** any framework plugin (e.g. `react()`) in the plugins array.

---

## Internal SDK Dependencies

The SDK depends internally on these packages:

- `@pa-client/powerapps-player-services`
- `@microsoft/powerapps-player-actions`
- `@microsoft/powerapps-data`

These are private implementation details — importing from them directly is unsupported and may break without notice.
