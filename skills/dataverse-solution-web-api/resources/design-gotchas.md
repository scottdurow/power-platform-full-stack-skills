# Dataverse OData Runtime Gotchas

Common pitfalls when working with the Dataverse OData API at runtime.
These apply to any client (Code Apps, Power Pages, custom apps) that calls the Dataverse Web API.

## System-Managed Fields — NEVER Send These

When creating or updating Dataverse records, NEVER include these fields in the payload:

- **Ownership:** `ownerid`, `owneridtype`, `owninguser`, `owningteam`, `owningbusinessunit`
- **State:** `statecode`, `statuscode`
- **Timestamps:** `createdon`, `modifiedon`, `createdby`, `modifiedby`
- **Metadata:** `versionnumber`
- **Primary key on CREATE:** e.g., `accountid`, `contactid` (Dataverse auto-generates these)

Violation causes errors like: `PrimitiveValue node with non-null value... 'ownerid'`

### How to Strip System Fields

Before sending a record to the API, remove system-managed fields:

```typescript
const SYSTEM_FIELDS = new Set([
  'ownerid', 'owneridtype', 'owninguser', 'owningteam', 'owningbusinessunit',
  'statecode', 'statuscode',
  'createdon', 'modifiedon', 'createdby', 'modifiedby',
  'versionnumber',
]);

function stripSystemFields(record: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(record).filter(([key]) => !SYSTEM_FIELDS.has(key.toLowerCase()))
  );
}
```

## Boolean Fields — OData Expects Actual Booleans

Dataverse OData expects `true`/`false` booleans, not `0`/`1` integers.
Generated TypeScript types may suggest numeric values — cast accordingly.

```typescript
// ❌ WRONG — causes: Cannot convert literal '1' to expected type 'Edm.Boolean'
updates.iscompleted = value ? 1 : 0;

// ✅ CORRECT
updates.iscompleted = value as any;
```

When reading booleans back, force them with `!!`:

```typescript
isCompleted: !!record.iscompleted
```

## Lookup Fields — Use `@odata.bind` Syntax

When setting a lookup (relationship) field, use `@odata.bind` format:

```typescript
// ❌ WRONG — setting the raw GUID
record._parentid_value = "00000000-0000-0000-0000-000000000001";

// ✅ CORRECT
record["parentid@odata.bind"] = "/accounts(00000000-0000-0000-0000-000000000001)";
```

To clear a lookup, set it to `null`:

```typescript
record["parentid@odata.bind"] = null;
```

## Navigation Properties vs Field Names

- **Read** operations return `_fieldname_value` (e.g., `_ownerid_value`)
- **Write** operations use `fieldname@odata.bind` (e.g., `ownerid@odata.bind`)
- **Expand** operations use the navigation property name (e.g., `ownerid`)

Never mix these up — the API returns different errors depending on the context.

## Date Fields — UTC Behavior

- Dataverse stores all dates in UTC
- The OData API returns dates in ISO 8601 format with `Z` suffix
- When sending dates, always use UTC format: `"2024-01-15T00:00:00Z"`
- If converting from local time, ensure proper UTC conversion before sending

## Decimal Precision

- Decimal columns have a fixed precision set at creation time (0-10 decimal places)
- The API will silently round values that exceed the precision
- Always check the column's `Precision` property to know the expected decimal places

## PATCH vs PUT

- Always use `PATCH` for updates (partial update)
- `PUT` requires ALL fields and will null out any field not included
- There is almost never a reason to use `PUT` with Dataverse

## Metadata Propagation Delays

After creating tables or columns via the Web API, metadata propagation can take 3-10 seconds. Common symptoms:

- Columns fail with `0x80040216` immediately after table creation
- Lookup `@odata.bind` operations fail with "Invalid property" shortly after column creation
- `EntityDefinitions` GET returns 404 for a just-created table

**Mitigation:**

1. **After table creation** — wait 3-5 seconds before adding columns
2. **After column creation** — wait 5-10 seconds before inserting records that use `@odata.bind` on those lookups
3. **Force cache refresh** — `GET /api/data/v9.2/EntityDefinitions(LogicalName='<table>')` before retry
4. **Timeout ≠ failure** — if a create call times out, always check if the entity/column exists before retrying (it likely succeeded)

```powershell
# After table creation, force cache refresh before adding columns
Start-Sleep -Seconds 5
$null = Invoke-RestMethod -Uri "$envUrl/api/data/v9.2/EntityDefinitions(LogicalName='$logicalName')" -Headers $headers
```

## Common Dataverse Error Codes

| Error Code | Meaning | Recovery |
|---|---|---|
| `0x80040216` | Transient metadata cache error. Column or table metadata not yet propagated. | Wait 3-5 seconds and retry. Usually succeeds on second attempt. |
| `0x80040237` | Schema name already exists. | Verify the column/table exists before creating — it may have been created by a previous timed-out call. |
| `0x80048d19` | Invalid property in payload. A field name doesn't match any column on the table. | Check logical column names — use `EntityDefinitions(LogicalName='...')/Attributes` to verify. |
| `0x8004431a` | Publisher prefix mismatch. | Ensure all schema names use the solution's publisher prefix. |
| `0x80060891` | Metadata cache not ready after table creation. | Call `GET EntityDefinitions(LogicalName='...')` first to force cache refresh, then retry. |
| `0x80048408` | Privilege check failed. | User lacks required security role. Check security roles in the admin center. |
| `0x80060888` | Entity already exists. | Skip creation — use the idempotent pattern (check before create). |
| `0x80044153` | Attribute already exists. | Skip column creation — it already exists. |
| `0x8004431A` | Relationship already exists. | Skip relationship creation. |

Always translate error codes to plain English before presenting them to the user.

## After Creating Columns: Report Logical Names

After creating columns via Web API, **always report the actual logical names** to the user. Column names may be normalized or prefixed in ways the user doesn't expect. Summarize in a table:

| Display Name | Logical Name | Type |
|---|---|---|
| Email | cr9ac_email | String |
| Tier | cr9ac_tier | Picklist |
| Customer | cr9ac_customerid | Lookup |

This prevents downstream failures when the user tries to insert data using incorrect column names.
