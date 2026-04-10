# Dataverse CRUD Patterns for Code Apps

## Contents

- [Generated Files](#generated-files)
- [Create a Record](#create-a-record)
- [Read a Single Record](#read-a-single-record)
- [Read Multiple Records](#read-multiple-records)
- [Update a Record](#update-a-record)
- [Delete a Record](#delete-a-record)
- [React Integration Pattern](#react-integration-pattern)
Detailed examples for Create, Read, Update, and Delete operations using generated Dataverse
service classes in Power Apps Code Apps.

> **SDK Note:** Compatible with `@microsoft/power-apps` SDK v1.0.3+.
> Do NOT call `initialize()` — it was removed in SDK v1.0. Data calls can be made immediately.

---

## Generated Files

When you add a Dataverse data source:

```bash
pac code add-data-source --dataset accounts
```

Two files are generated:

- `generated/models/AccountsModel.ts` — TypeScript type definition matching the Dataverse table schema
- `generated/services/AccountsService.ts` — Service class with CRUD methods

Import them:

```typescript
import { AccountsService } from "./generated/services/AccountsService";
import type { Accounts } from "./generated/models/AccountsModel";
```

---

## Create a Record

Exclude system-managed or read-only columns (primary keys, ownership fields, `statecode`) when creating:

```typescript
const newAccount = {
  name: "Contoso Ltd",
  accountnumber: "ACC001",
  address1_city: "Seattle",
};

try {
  const result = await AccountsService.create(
    newAccount as Omit<Accounts, "accountid">
  );

  if (result.success && result.data) {
    console.log("Account created:", result.data);
    return result.data;
  } else {
    // create() returns result.success = false when a plugin rejects
    console.error("Create failed:", result.error?.message);
  }
} catch (err) {
  console.error("Failed to create account:", err);
  throw err;
}
```

> **⚠️ Always check `result.success` before accessing `result.data`.** When a plugin
> rejects the create (e.g., validation, duplicate detection), `result.success` is `false`
> and `result.data` is `undefined`. Accessing `result.data.accountid` without the check
> throws `Cannot read properties of undefined`.

> **Gotcha:** `create()` may not return the full record in `result.data` — some fields
> (computed columns, auto-number, server-set defaults) are missing. The robust pattern is
> to extract the new record ID from the result and **re-fetch by ID** to get the complete record:
>
> ```typescript
> const createResult = await AccountsService.create(newAccount as Omit<Accounts, "accountid">);
> if (!createResult.success) throw new Error(createResult.error?.message ?? "Create failed");
> const newId = createResult.data?.accountid;
> if (newId) {
>   const fullRecord = await AccountsService.get(newId);
>   return fullRecord.data;
> }
> ```

### Columns to Exclude on Create

Do not include these system-managed fields:

- Primary key (e.g., `accountid`)
- `ownerid`, `owneridname`, `owneridtype`, `owneridyominame`
- `statecode`, `statuscode`
- `createdon`, `modifiedon`, `createdby`, `modifiedby`

> **⚠️ `ownerid` is an EntityReference (lookup), not a string.** Passing `ownerid: ''`
> causes `PrimitiveValue where StartArray expected`. Use `as never` to bypass the
> generated type's required field checks if needed.

Use `Omit<EntityType, 'primarykeyfield'>` for type safety.

---

## Read a Single Record

Retrieve by primary key:

```typescript
const accountId = "00000000-0000-0000-0000-000000000000";

try {
  const result = await AccountsService.get(accountId);
  if (result.data) {
    console.log("Account retrieved:", result.data);
  }
} catch (err) {
  console.error("Failed to retrieve account:", err);
}
```

---

## Read Multiple Records

### Basic List

```typescript
try {
  const result = await AccountsService.getAll();
  if (result.data) {
    const accounts = result.data;
    console.log(`Retrieved ${accounts.length} accounts`);
  }
} catch (err) {
  console.error("Failed to retrieve accounts:", err);
}
```

### With Query Options (IGetAllOptions)

The `getAll` method accepts an options parameter implementing `IGetAllOptions`:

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
> If you use `select: ['esd_name']`, lookup value fields like `_esd_eventid_value`
> will be `undefined`. Either omit `select` entirely (fine for small tables) or
> explicitly include the `_xxx_value` fields you need.

### Filtered and Sorted Query

```typescript
const fetchAccounts = async () => {
  const options: IGetAllOptions = {
    select: ["name", "accountnumber", "address1_city"],
    filter: "address1_country eq 'USA'",
    orderBy: ["name asc"],
    top: 50,
  };

  try {
    const result = await AccountsService.getAll(options);
    return result.data || [];
  } catch (err) {
    console.error("Failed to fetch accounts:", err);
    return [];
  }
};
```

### Common OData Filter Expressions

```
filter: "name eq 'Contoso'"                        // Equals
filter: "revenue gt 1000000"                       // Greater than
filter: "contains(name, 'tech')"                   // Contains
filter: "startswith(name, 'Con')"                  // Starts with
filter: "statecode eq 0"                           // Active records
filter: "name eq 'Contoso' and address1_city eq 'Seattle'"  // AND
filter: "address1_city eq 'Seattle' or address1_city eq 'Portland'"  // OR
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

  // The service returns a skipToken if more pages exist
  skipToken = result.skipToken;
} while (skipToken);

console.log(`Total records: ${allRecords.length}`);
```

---

## Update a Record

Only include the properties you are changing. Do not send unchanged properties — this avoids
false audit entries and unintended business logic triggers.

```typescript
const accountId = "00000000-0000-0000-0000-000000000000";
const changes = {
  name: "Contoso Ltd (Updated)",
  telephone1: "555-0123",
};

try {
  await AccountsService.update(accountId, changes);
  console.log("Account updated successfully");
} catch (err) {
  console.error("Failed to update account:", err);
}
```

**Important:** Sending all properties of a previously-retrieved record (even unchanged ones)
causes false updates that corrupt auditing data and can trigger unintended business logic.

---

## Delete a Record

```typescript
const accountId = "00000000-0000-0000-0000-000000000000";

try {
  await AccountsService.delete(accountId);
  console.log("Account deleted successfully");
} catch (err) {
  console.error("Failed to delete account:", err);
}
```

---

## React Integration Pattern

```typescript
import { useEffect, useState } from "react";
import { AccountsService } from "./generated/services/AccountsService";
import type { Accounts } from "./generated/models/AccountsModel";

export function AccountList() {
  const [accounts, setAccounts] = useState<Accounts[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const result = await AccountsService.getAll({
          select: ["name", "accountnumber", "address1_city"],
          orderBy: ["name asc"],
          top: 50,
        });
        setAccounts(result.data || []);
      } catch (err) {
        setError("Failed to load accounts");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <ul>
      {accounts.map((account) => (
        <li key={account.accountid}>
          {account.name} — {account.address1_city}
        </li>
      ))}
    </ul>
  );
}
```
