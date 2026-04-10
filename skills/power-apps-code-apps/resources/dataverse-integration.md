# Dataverse Integration for Code Apps

## Contents

- [Prerequisites](#prerequisites)
- [Step 1: Add a Dataverse Data Source](#step-1-add-a-dataverse-data-source)
- [Step 2: Use the Generated Service Files](#step-2-use-the-generated-service-files)
- [Step 3: Query with IGetAllOptions](#step-3-query-with-igetalloptions)
- [Step 4: Understand Dataverse-Specific Behaviors](#step-4-understand-dataverse-specific-behaviors)
- [Key Differences from Azure SQL](#key-differences-from-azure-sql)
- [Development Strategy](#development-strategy)
- [Important Notes](#important-notes)
Guide for connecting Power Apps Code Apps to Dataverse tables using the built-in `dataverse` connector.
Dataverse is the default data source for Code Apps, providing typed CRUD access via generated service classes.

> **SDK Note:** This resource is compatible with `@microsoft/power-apps` SDK v1.0.3+.
> Do NOT call `initialize()` — it was removed in SDK v1.0. Data calls and context retrieval
> can be made immediately. See the main SKILL.md critical rules.

---

## Prerequisites

Before connecting your Code App to Dataverse:

1. **Code App initialized** with `pac code init` already complete
2. **PAC CLI authenticated** — `pac auth create --deviceCode` completed and connected to the correct environment
3. **Dataverse tables exist** in the target environment with the columns you need

**No external connection setup needed.** Unlike Azure SQL or other connectors, Dataverse is
built-in to Power Platform. There is no connection ID, no connection reference, and no
external authentication to configure — the Power Apps host handles all of this automatically.

---

## Step 1: Add a Dataverse Data Source

Use `pac code add-data-source` with the `dataverse` connector type:

```bash
pac code add-data-source -a dataverse -t <table-logical-name>
```

### Parameters

| Parameter | Description | Example |
|-----------|-------------|---------|
| `-a` | Connector type (always `"dataverse"` for Dataverse tables) | `"dataverse"` |
| `-t` | Table logical name (singular, lowercase) | `"account"`, `"contact"`, `"cr4fc_project"` |

### Full Example

```bash
pac code add-data-source -a dataverse -t account
pac code add-data-source -a dataverse -t contact
pac code add-data-source -a dataverse -t cr4fc_project
```

Repeat for each Dataverse table your app needs.

---

## Step 2: Use the Generated Service Files

The `pac code add-data-source` command generates TypeScript files in the `generated/` directory.
Each table gets a service class and a model type:

```
generated/
  services/
    AccountsService.ts
    ContactService.ts
  models/
    AccountsModel.ts
    ContactModel.ts
```

### Import Pattern

```typescript
import { AccountsService } from "./generated/services/AccountsService";
import type { Accounts } from "./generated/models/AccountsModel";
```

### Available Methods

Dataverse service classes expose these methods:

| Method | Description | Signature |
|--------|-------------|-----------|
| `create()` | Create a new record | `create(record: Partial<T>): Promise<IOperationResult<T>>` |
| `get()` | Retrieve a single record by ID | `get(id: string): Promise<IOperationResult<T>>` |
| `getAll()` | Query multiple records | `getAll(options?: IGetAllOptions): Promise<IOperationResult<T[]>>` |
| `update()` | Update an existing record | `update(id: string, record: Partial<T>): Promise<IOperationResult<void>>` |
| `delete()` | Delete a record | `delete(id: string): Promise<IOperationResult<void>>` |
| `getMetadata()` | Retrieve table/column metadata | `getMetadata(options?: GetEntityMetadataOptions): Promise<IOperationResult<EntityMetadata>>` |

The `getMetadata()` method is **Dataverse-specific** — it is not available on non-Dataverse
connectors like Azure SQL.

### Basic Data Access

```typescript
import { AccountsService } from "./generated/services/AccountsService";

// Get all accounts (no filtering)
const result = await AccountsService.getAll();
if (result.success) {
  const accounts = result.data; // Accounts[]
}

// Get a single account by ID
const single = await AccountsService.get("00000000-0000-0000-0000-000000000000");
if (single.success && single.data) {
  console.log(single.data.name);
}
```

For complete CRUD code examples (create, read, update, delete with pagination and React
integration patterns), read `resources/dataverse-crud-patterns.md`.

---

## Step 3: Query with IGetAllOptions

The `getAll()` method accepts an options parameter for filtering, sorting, and pagination:

```typescript
interface IGetAllOptions {
  maxPageSize?: number;  // Maximum records per page
  select?: string[];     // Specific columns to retrieve
  filter?: string;       // OData filter expression
  orderBy?: string[];    // Sort columns (e.g., ["name asc"])
  top?: number;          // Maximum total records
  skip?: number;         // Records to skip
  skipToken?: string;    // Server-side pagination token
}
```

**Always use `select`** to limit columns retrieved — do not fetch all columns.

> **⚠️ Lookup value fields (`_xxx_value`) are NOT included in `select` results.**
> If you use `select: ['esd_name', 'esd_starttime']`, any lookup value fields like
> `_esd_eventid_value` or `_esd_roomid_value` will be `undefined` in the response.
> Either omit `select` entirely (returns all fields — fine for small tables) or
> explicitly include the lookup value fields: `select: ['esd_name', '_esd_eventid_value']`.
> This is a common source of bugs where records load but lookups appear empty.

### Filtered and Sorted Query

```typescript
const result = await AccountsService.getAll({
  select: ["name", "accountnumber", "address1_city"],
  filter: "statecode eq 0 and contains(name, 'Contoso')",
  orderBy: ["name asc"],
  top: 50,
});

if (result.success) {
  const accounts = result.data || [];
  console.log(`Found ${accounts.length} accounts`);
}
```

### Common OData Filter Expressions

```
filter: "name eq 'Contoso'"                                         // Equals
filter: "revenue gt 1000000"                                        // Greater than
filter: "contains(name, 'tech')"                                    // Contains
filter: "startswith(name, 'Con')"                                   // Starts with
filter: "statecode eq 0"                                            // Active records
filter: "name eq 'Contoso' and address1_city eq 'Seattle'"          // AND
filter: "address1_city eq 'Seattle' or address1_city eq 'Portland'" // OR
```

### Server-Side Pagination

Use `skipToken` for paging through large result sets:

```typescript
let allRecords: Accounts[] = [];
let skipToken: string | undefined;

do {
  const result = await AccountsService.getAll({
    select: ["name", "accountnumber"],
    top: 100,
    skipToken,
  });

  if (result.data) {
    allRecords = [...allRecords, ...result.data];
  }

  skipToken = result.skipToken;
} while (skipToken);
```

### IOperationResult&lt;T&gt; Interface

All service methods return `IOperationResult<T>`:

```typescript
interface IOperationResult<T> {
  success: boolean;
  data: T;
  error: Error | undefined;
  skipToken: string | undefined;
  count: number | undefined;
}
```

---

## Step 4: Understand Dataverse-Specific Behaviors

### Formatted Values vs Raw Values

**CRITICAL:** Formatted (display) values are NOT OData columns and cannot be used in `select`.

| Field Type | Display Value (NOT queryable) | Raw Value (queryable) |
|---|---|---|
| Lookup | `pic_playername` (display name) | `_pic_player_value` (GUID) |
| Choice | `pic_difficultyname` (label text) | `pic_difficulty` (integer value) |
| DateTime | `createdon@OData.Community.Display.V1.FormattedValue` | `createdon` (ISO string) |

**Wrong — causes OData error:**

```typescript
const scores = await GameScoreService.getAll({
  select: ["pic_score", "pic_playername"], // ERROR: pic_playername is not a column
});
```

**Right:**

```typescript
const scores = await GameScoreService.getAll({
  select: ["pic_score", "_pic_player_value"], // GUID of the related player
});
```

### Type Casting for Model Fields

**All generated model fields are typed as `string`**, regardless of the actual Dataverse
column type. You must explicitly cast numeric fields.

**Wrong — string comparison:**

```typescript
// "9" > "10" evaluates to true (string comparison)!
if (record.pic_score > record.pic_highscore) { ... }
```

**Right — numeric casting:**

```typescript
if (Number(record.pic_score) > Number(record.pic_highscore)) { ... }
```

Always use `Number()` when comparing numeric values, performing arithmetic, or passing
to APIs that expect numbers.

### TimeZoneIndependent DateTime Fields

Datetime columns with `DateTimeBehavior: TimeZoneIndependent` store a literal date/time
with no timezone conversion. However, the OData API returns these values with a trailing
`Z` suffix (e.g., `"2026-06-15T09:00:00Z"`) even though the `Z` is semantically meaningless
— the value represents venue-local time, not UTC.

**This causes matching bugs** if your code generates time keys without `Z` (e.g., for
grid lookups, Map keys, or comparisons):

```typescript
// BAD — Map key is "2026-06-15T09:00:00" but Dataverse returns "2026-06-15T09:00:00Z"
const key = slotLookup.get(roomId)?.get("2026-06-15T09:00:00"); // undefined!

// GOOD — strip trailing Z in the mapper function
const startTime = rawTime?.endsWith('Z') ? rawTime.slice(0, -1) : rawTime;
```

**Rule:** When mapping TimeZoneIndependent fields from Dataverse to domain models,
always strip the trailing `Z` in the mapper function so comparisons and lookups work correctly.

### Partial Updates Only

When updating a record, **only include the properties you are changing**. Do not send
unchanged properties — this avoids false audit entries and unintended business logic triggers.

```typescript
// WRONG — sends all fields, corrupts audit trail
const account = (await AccountsService.get(id)).data;
account.name = "Updated Name";
await AccountsService.update(id, account); // Sends ALL fields

// RIGHT — sends only changed fields
await AccountsService.update(id, { name: "Updated Name" });
```

### Columns to Exclude on Create

Do not include these system-managed fields when creating records:

- Primary key (e.g., `accountid`)
- `ownerid`, `owneridname`, `owneridtype`, `owneridyominame`
- `statecode`, `statuscode`
- `createdon`, `modifiedon`, `createdby`, `modifiedby`

> **⚠️ `ownerid` is an EntityReference (lookup), not a string.** The generated type may
> mark `ownerid: string` as required, but passing `ownerid: ''` causes an OData error:
> `PrimitiveValue where StartArray expected`. Dataverse auto-sets the owner to the calling
> user and statecode to Active. Use `as never` to bypass the generated type's required field checks:
>
> ```typescript
> const result = await Service.create({
>   esd_name: "New Record",
>   esd_starttime: startTime,
> } as never);
> ```

Use `Omit<EntityType, 'primarykeyfield'>` for type safety:

```typescript
const result = await AccountsService.create(
  newAccount as Omit<Accounts, "accountid">
);
```

### Entity Metadata Retrieval

Dataverse services expose `getMetadata()` for retrieving table and column metadata at runtime:

```typescript
const meta = await AccountsService.getMetadata({
  metadata: ["Privileges", "DisplayName"],
  schema: {
    columns: ["name", "emailaddress1"],
    manyToOne: true,
  },
});
```

```typescript
interface GetEntityMetadataOptions {
  metadata?: string[];       // Entity-level props (e.g., ["Privileges","DisplayName"])
  schema?: {
    columns?: "all" | string[];   // "all" or array of column logical names
    oneToMany?: boolean;
    manyToOne?: boolean;
    manyToMany?: boolean;
  };
}
```

---

## Key Differences from Azure SQL

| Aspect | Dataverse | Azure SQL |
|--------|-----------|-----------|
| Connector type | `dataverse` | `shared_sql` |
| Connection setup | None (built-in) | Requires SQL Server connection + connection ID |
| Data access | CRUD methods (`create`, `get`, `getAll`, `update`, `delete`) | Stored procedure calls |
| Result format | Direct entity arrays via `IOperationResult<T>` | `ResultSets.Table1` wrapper |
| Query options | `IGetAllOptions` (OData `$filter`, `$select`, `$orderBy`) | Stored procedure parameters |
| Schema source | Dataverse table metadata (`getMetadata()`) | SQL stored procedure signatures |
| CLI command | `pac code add-data-source -a dataverse -t <table>` | `pac code add-data-source -a shared_sql -c <connId> -d <server,db> -sp <sproc>` |

---

## Development Strategy

For fast local development, use the `ioc-development-pattern` skill to build against in-memory
test data before connecting to Dataverse. Define service interfaces, implement in-memory versions,
build the full UI, then swap to Dataverse implementations using the generated service classes
shown above. This eliminates environment dependencies during UI development.

---

## Important Notes

- **No FetchXML via generated services** — The generated service classes only support OData `$filter`, `$select`, and `$orderBy`. For aggregate queries (count, sum, groupby) or queries on lookup columns, use FetchXML via the raw OData endpoint — see `resources/delegate-queries.md` for patterns and a reusable `odataClient.ts`.
- **No Dataverse actions/functions** — Custom actions and functions cannot be called from generated services.
- **No polymorphic lookups** — Polymorphic lookup columns (e.g., `regardingobjectid`) are not supported.
- **No alternate key support** — Records can only be referenced by primary key (GUID).
- **No option set metadata** — Option set label retrieval is not available through the generated services.
- **No environment variables** — Environment variable values cannot be accessed from the SDK.
- **Always use `select`** — Fetching all columns degrades performance and may return unexpected data shapes.
- **All model fields are `string`** — Cast numeric fields with `Number()` before comparison or arithmetic.
- **Network debugging** — Filter browser dev tools to `dynamics.com` to isolate Dataverse API calls.
