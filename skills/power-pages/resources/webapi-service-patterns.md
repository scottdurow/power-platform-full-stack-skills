# Web API Service Patterns

## Contents

- [Entity Types (Step 4)](#entity-types-step-4)
- [Service Layer (Step 5)](#service-layer-step-5)
- [Framework Hooks (Step 6)](#framework-hooks-step-6)
This reference contains the code-generation patterns for entity types (Step 4), service layer (Step 5), and framework hooks (Step 6). All examples use the `Product` table as reference — replace table names, columns, entity set, and prefix with the actual target table.

---

## Entity Types (Step 4)

### OData Entity Interface

Define an interface matching the raw Dataverse column schema:

```typescript
// Raw OData entity — matches Dataverse column logical names exactly
export interface ProductEntity {
  cr4fc_productid: string;
  cr4fc_name?: string;
  cr4fc_description?: string;
  cr4fc_price?: number;
  cr4fc_status?: number;
  cr4fc_imageurl?: string;
  // Lookup raw values use _<navigation>_value pattern
  _cr4fc_category_value?: string;
  // Expanded navigation properties
  cr4fc_Category?: { cr4fc_categoryid: string; cr4fc_name?: string };
  createdon?: string;
  modifiedon?: string;
  // Index signature for OData formatted value annotations
  [key: string]: unknown;
}
```

> **Power Pages Web API Restriction: System Fields.** The Power Pages `/_api/` endpoint restricts access to certain system fields that are available via the direct Dataverse API (`/api/data/v9.2/`). Fields like `statecode`, `statuscode`, `ownerid`, `createdby`, `modifiedby`, and other system-managed columns may return errors or be silently excluded. Only include system fields (`createdon`, `modifiedon`) that are explicitly exposed via your table permission's field list in site settings. Test system field access during development — do not assume parity with the Dataverse API.

**Naming rules:**

- Interface: PascalCase table name + `Entity` suffix
- Properties: exact Dataverse logical names (all lowercase with publisher prefix)
- Lookup raw values: `_<navigation_property>_value`
- Expanded lookups: PascalCase navigation property with nested object type
- Always include `[key: string]: unknown` for formatted value annotation access

### Domain Type

Define a clean application type that the UI consumes:

```typescript
// Clean domain type for UI consumption
export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  status: 'active' | 'inactive' | 'archived';
  imageUrl: string;
  category: string;
  categoryId?: string;
  createdAt: string;
  updatedAt: string;
}
```

### Option Set Constants

If the table has choice/optionset columns, define typed constants. **Always verify integer values from Dataverse metadata** — never guess. Query `EntityDefinitions(LogicalName='<table>')/Attributes(LogicalName='<column>')/Microsoft.Dynamics.CRM.PicklistAttributeMetadata?$expand=OptionSet` to get the real values. Option sets can use 8-digit (e.g., `10000000`) or 9-digit (e.g., `100000000`) integers — using the wrong digit count causes silent data integrity issues.

```typescript
export const PRODUCT_STATUS = {
  active: 100000000,
  inactive: 100000001,
  archived: 100000002,
} as const;

export type ProductStatusKey = keyof typeof PRODUCT_STATUS;

const STATUS_LABELS = Object.fromEntries(
  Object.entries(PRODUCT_STATUS).map(([key, val]) => [val, key])
) as Record<number, ProductStatusKey>;
```

### Input Types

Define create/update input types that represent what the caller provides:

```typescript
export interface CreateProductInput {
  name: string;
  description?: string;
  price: number;
  status?: ProductStatusKey;
  imageUrl?: string;
  categoryId?: string;
}

export interface UpdateProductInput {
  name?: string;
  description?: string;
  price?: number;
  status?: ProductStatusKey;
  imageUrl?: string;
  categoryId?: string;
}
```

### Entity-to-Domain Mapper

Create a mapping function that converts the raw OData entity to the clean domain type:

```typescript
import { getFormattedValue } from '../shared/powerPagesApi';

export const mapProductEntity = (entity: ProductEntity): Product => ({
  id: entity.cr4fc_productid,
  name: entity.cr4fc_name ?? '',
  description: entity.cr4fc_description ?? '',
  price: entity.cr4fc_price ?? 0,
  status: STATUS_LABELS[entity.cr4fc_status ?? 0] ?? 'active',
  imageUrl: entity.cr4fc_imageurl ?? '',
  category: getFormattedValue(entity, '_cr4fc_category_value') ?? 'Uncategorized',
  categoryId: entity._cr4fc_category_value,
  createdAt: entity.createdon ?? new Date().toISOString(),
  updatedAt: entity.modifiedon ?? entity.createdon ?? new Date().toISOString(),
});
```

Use `getFormattedValue()` for lookup display names and option set labels — these come from the `Prefer: odata.include-annotations` header.

> **GUID normalization:** Always normalize GUIDs to lowercase when using them as Map keys, for equality comparisons, or for deduplication. Dataverse returns GUIDs in mixed case — `A1B2C3...` and `a1b2c3...` may refer to the same record but won't match without `.toLowerCase()`.

### DateTime Mapping Rules (CRITICAL)

Dataverse DateTime columns return **full UTC ISO 8601 strings** (e.g., `"2026-03-07T16:13:18Z"`) through the `/_api/` endpoint. Incorrect handling causes dates to display **one day behind** in negative-UTC-offset timezones like US Pacific (UTC−8).

**Rule 1: Never strip time from UTC timestamps in mappers.**

```typescript
// ❌ NEVER DO THIS — causes off-by-one-day in negative UTC offsets
createdAt: (entity.createdon as string)?.split('T')[0],

// ✅ Pass the full ISO string through
createdAt: entity.createdon ?? new Date().toISOString(),
```

**Rule 2: Format dates only at the UI layer.** The service/mapping layer should pass raw ISO strings. Formatting (`toLocaleDateString`, etc.) happens only in components or a shared display utility:

```typescript
// Shared date display utility
export function formatDate(dateStr: string): string {
  let date: Date;
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    // Date-only: parse as local timezone (not UTC midnight)
    const [y, m, d] = dateStr.split('-').map(Number);
    date = new Date(y, m - 1, d);
  } else {
    // Full ISO string: new Date() handles UTC→local correctly
    date = new Date(dateStr);
  }
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
```

**Why date-only strings break:** JavaScript's `Date` constructor parses `"2026-03-07"` as UTC midnight. In PST (UTC−8), that becomes `Mar 6, 2026 4:00 PM` — one day behind. The 3-argument `new Date(y, m-1, d)` constructor uses **local** midnight, avoiding the shift.

**Rule 3: Keep model types as `string`, not `Date`.** All date fields in TypeScript interfaces should use `string`. Parse to `Date` only at the moment of display.

**Rule 4: Use `new Date().toISOString()` for client-generated timestamps.**

```typescript
// ✅ Correct — full ISO with timezone
appliedDate: new Date().toISOString(),
// → "2026-03-07T16:13:18.000Z"

// ❌ Wrong — date-only in UTC, will shift
appliedDate: new Date().toISOString().split('T')[0],
// → "2026-03-07"
```

**Rule 5: Don't rely on `@OData.Community.Display.V1.FormattedValue` for dates.** The formatted value annotation uses the Dataverse org's timezone, not the browser's. Always parse the raw UTC value and let `toLocaleDateString()` handle localization.

**Rule 6: Test date display from a negative-UTC-offset timezone** (e.g., US Pacific, UTC−8). Test with timestamps near midnight UTC (`T23:30:00Z`, `T00:30:00Z`) — these are the most likely to shift days across timezone boundaries.

### Lookup Property Rules

Lookups in Dataverse expose **two distinct properties**. Understanding the difference is critical:

**On retrieval (GET):**

- **GUID property** — Automatically named `_{logicalname}_value`. Contains the raw lookup ID. Use for filtering, logic, and foreign-key references. Include in `$select`.
- **Navigation property** — Named after the relationship (e.g., `cr4fc_Category`). Use with `$expand` to fetch related record details. **CASE-SENSITIVE** — must match the schema name exactly (typically PascalCase). A case mismatch produces a silent 400 error or empty results with no helpful error message.

> **CRITICAL: Navigation property names are CASE-SENSITIVE.** Using `cr4fc_category` (lowercase) instead of `cr4fc_Category` (PascalCase) in `$expand` or `@odata.bind` will cause "Undeclared Property" errors or silent failures. Always verify the exact case from the metadata API (Step 2.5.4 of `agent-webapi-integration.md`) or the Dataverse schema browser. The `ReferencingEntityNavigationPropertyName` from the relationships metadata is the authoritative source.

```typescript
// $select includes the GUID property for the raw ID
'$select': '_{prefix}_categoryid_value,{prefix}_name'
// $expand uses the Navigation Property to get related data — CASE SENSITIVE
'$expand': '{prefix}_Category($select={prefix}_categoryid,{prefix}_name)'
// $filter uses the GUID property
'$filter': `_{prefix}_categoryid_value eq ${categoryId}`
```

**On create/update (POST/PATCH):**

- You **cannot** set a lookup by sending a GUID to the `_value` property. You **must** use `@odata.bind` on the **Navigation Property**.
- Syntax: `"NavigationProperty@odata.bind": "/entity_set_name(GUID)"`
- The Navigation Property in `@odata.bind` is also **case-sensitive**.

```typescript
// CORRECT — uses Navigation Property name (CASE-SENSITIVE)
body['cr4fc_Category@odata.bind'] = `/cr4fc_categories(${categoryId})`;

// WRONG — using the GUID property name causes "Undeclared Property" error
body['_cr4fc_categoryid_value'] = categoryId; // ❌ Does NOT work

// WRONG — wrong case causes "Undeclared Property" error
body['cr4fc_category@odata.bind'] = `/cr4fc_categories(${categoryId})`; // ❌ Case mismatch
```

**Common error:** If you get an "Undeclared Property" error on POST/PATCH, you are likely using the logical name (all lowercase) instead of the **Navigation Property name** (case-sensitive, matches the schema name).

**To clear a lookup**, set the `@odata.bind` annotation to `null`:

```typescript
body['cr4fc_Category@odata.bind'] = null; // unbinds the relationship
```

---

## Service Layer (Step 5)

Create a service module with CRUD operations for the target table. Place it following project conventions. Default: `src/shared/services/<tableName>Service.ts`.

### Pagination Strategy

**Every list/query operation MUST be paginated.** Never fetch unbounded data. Two pagination approaches exist — choose based on the use case:

**Cursor-based pagination (`$top` + `@odata.nextLink`)** — Use for UI list views with paging controls. The `list` function below uses this approach. Always include `$count=true` to get the total record count efficiently without fetching all rows. **Note:** Dataverse Web API does **not** support the `$skip` query option. Use `@odata.nextLink` from each response to fetch the next page.

**Client-side pagination (`fetchAllPages`)** — Use only when you genuinely need every record (e.g., populating a local dropdown, building a lookup map, exporting data). Uses the `fetchAllPages` helper from the core API client which follows `@odata.nextLink` with a safety iteration limit.

**Never omit `$top`.** An API call without `$top` returns the server's default page size (typically 5000 records). Always set an explicit `$top` to control payload size.

### NON-NEGOTIABLE: Server-Side Sorting, Filtering, and Pagination

> **If the user will see sorted, filtered, or paginated data — the server does the
> sorting, filtering, and paginating. The client renders what the server returns.
> No exceptions.**

These rules are MANDATORY for every Power Pages list/search screen. Client-side
sorting and filtering produce WRONG RESULTS when pagination is active.

**Rule 1: `$orderby` must come from the server — never sort a page client-side.**

```typescript
// BAD — sorts only the current page of 12 items
const sorted = [...data.items].sort((a, b) => a.price - b.price);

// GOOD — sorting delegated to server
const url = buildODataUrl('cr4fc_products', {
  '$orderby': 'cr4fc_price asc',
  '$top': '12',
  '$count': 'true',
});
```

**Why:** Sorting 12 items from a 500-row dataset just rearranges that slice.
The user expects the cheapest 12 properties in the entire system — they get
a random subset resorted.

**Rule 2: `$filter` must come from the server — never filter client-side on paged data.**

```typescript
// BAD — fetches page then discards non-matching rows
const filtered = data.items.filter(x => amenityText.includes("Pool"));

// GOOD — filter sent to server before pagination
const url = buildODataUrl('cr4fc_products', {
  '$filter': `contains(cr4fc_amenitysummary, 'Pool')`,
  '$top': '12',
  '$count': 'true',
});
```

**Why:** Client-side filtering makes `totalCount` wrong. Server says 500 total
but only 3 have "Pool" — pagination shows 42 pages where 41 are empty.

**Rule 3: Sort option mapping — keep a SORT_MAP.**

```typescript
const SORT_MAP: Record<SortOption, string> = {
  "newest": "createdon desc",
  "price-asc": "cr4fc_price asc",
  "price-desc": "cr4fc_price desc",
  "bedrooms": "cr4fc_bedrooms desc",
};
// In service: '$orderby': SORT_MAP[sortOption] ?? 'createdon desc'
```

**Rule 4: When a filter CAN'T be delegated, document it.**

Some filters genuinely can't be delegated (e.g., Power Pages Web API doesn't support
`$expand` or `$apply=groupby` on lookups). In those cases:

1. Add a `// SERVER-SIDE LIMITATION:` comment explaining the constraint
2. Fetch a larger page to compensate (e.g., `$top=100` instead of 12)
3. Display approximate pagination ("Showing ~12 of ~500")
4. Never pretend the counts are accurate when they're not

**Rule 5: All sort/filter params in the service interface.**

```typescript
interface PropertySearchFilters {
  location?: string;        // $filter contains(cr4fc_city, ...)
  propertyType?: string[];  // $filter cr4fc_propertytype eq ...
  minPrice?: number;        // $filter cr4fc_price ge ...
  maxPrice?: number;        // $filter cr4fc_price le ...
  bedrooms?: number;        // $filter cr4fc_bedrooms ge ...
  amenityName?: string;     // $filter contains(cr4fc_amenitysummary, ...)
  sortBy?: SortOption;      // $orderby ...
  page?: number;            // pagination cursor
  pageSize?: number;        // $top
}
```

Every filter field in the UI MUST map to a server query parameter. If the UI has
a dropdown that doesn't get sent to the server, that's a bug.

**Rule 6: Counts use `$count=true` or aggregation — never fetch-all-and-count.**

```typescript
// BAD — fetches 10,000 rows to display "Active: 47"
const all = await listProducts({ pageSize: 99999 });
const count = all.items.filter(x => x.status === "active").length;

// GOOD — server returns just the count
const url = buildODataUrl('cr4fc_products', {
  '$filter': 'cr4fc_status eq 100000000',
  '$count': 'true',
  '$top': '0',  // Zero records, just get the count
});
```

### Verification Checklist for Power Pages List Screens

Before marking a search/list screen complete:

- [ ] Sort dropdown sends `$orderby` to the API (not sorting after fetch)
- [ ] All filter inputs send `$filter` to the API (not filtering after fetch)
- [ ] Pagination offset/cursor sent to API (not slicing after fetch)
- [ ] `totalCount` reflects the FILTERED count from `$count=true`
- [ ] Text search uses `contains()` in `$filter` (not JS `.includes()`)
- [ ] No `Array.prototype.sort()` on fetched results in screen component
- [ ] No `Array.prototype.filter()` on fetched results in screen component
- [ ] Dashboard counts use `$count=true` with `$top=0`

### Select Columns

Always specify exact columns in `$select`. Never use `*`. Only include columns the site actually needs:

```typescript
const PRODUCT_SELECT = [
  'cr4fc_productid',
  'cr4fc_name',
  'cr4fc_description',
  'cr4fc_price',
  'cr4fc_status',
  'cr4fc_imageurl',
  '_cr4fc_category_value', // Lookup GUID — use for filtering/logic
  'createdon',
  'modifiedon',
].join(',');

// Expand uses the Navigation Property (case-sensitive) to fetch related record
const PRODUCT_EXPAND = 'cr4fc_Category($select=cr4fc_categoryid,cr4fc_name)';
```

### List (with pagination and filtering)

```typescript
import {
  powerPagesFetch,
  buildODataUrl,
  escapeODataString,
  type ODataCollectionResponse,
  type PaginatedResult,
} from '../shared/powerPagesApi';

export interface ListParams {
  pageSize?: number;
  nextLink?: string;  // @odata.nextLink cursor from a previous response
  filter?: string;
  orderBy?: string;
  search?: string;
}

export const listProducts = async (params?: ListParams): Promise<PaginatedResult<Product>> => {
  const pageSize = params?.pageSize ?? 10;

  // If we have a nextLink from a previous response, use it directly.
  // Dataverse does NOT support $skip — pagination uses @odata.nextLink cursors.
  const url = params?.nextLink ?? buildODataUrl('cr4fc_products', {
    '$select': PRODUCT_SELECT,
    '$expand': PRODUCT_EXPAND,
    '$orderby': params?.orderBy ?? 'createdon desc',
    '$count': 'true',
    '$top': String(pageSize),
    '$filter': params?.filter,
  });

  const response = await powerPagesFetch<ODataCollectionResponse<ProductEntity>>(url);

  return {
    items: (response?.value ?? []).map(mapProductEntity),
    totalCount: response?.['@odata.count'] ?? response?.value?.length ?? 0,
    nextLink: response?.['@odata.nextLink'],
  };
};
```

### Get by ID

```typescript
export const getProductById = async (id: string): Promise<Product | null> => {
  const url = buildODataUrl(`cr4fc_products(${id})`, {
    '$select': PRODUCT_SELECT,
    '$expand': PRODUCT_EXPAND,
  });

  try {
    const entity = await powerPagesFetch<ProductEntity>(url);
    return entity ? mapProductEntity(entity) : null;
  } catch {
    return null;
  }
};
```

### Create (POST)

Send `Prefer: return=representation` to request the created entity in the response body. However, the API may return just a success status (e.g., 204) without a body — in that case, extract the created record ID from the `Location` response header and fetch the record:

```typescript
import {
  powerPagesFetchResponse,
  parseResponseBody,
  extractRecordId,
} from '../shared/powerPagesApi';

export const createProduct = async (payload: CreateProductInput): Promise<Product> => {
  const body: Record<string, unknown> = {
    cr4fc_name: payload.name,
    cr4fc_description: payload.description ?? '',
    cr4fc_price: payload.price,
    cr4fc_status: PRODUCT_STATUS[payload.status ?? 'active'],
    cr4fc_imageurl: payload.imageUrl ?? '',
  };

  // Bind lookups using @odata.bind
  if (payload.categoryId) {
    body['cr4fc_Category@odata.bind'] = `/cr4fc_categories(${payload.categoryId})`;
  }

  // Use powerPagesFetchResponse to access headers — the API may return the
  // created entity in the body or just a success status with a Location header
  const response = await powerPagesFetchResponse('/_api/cr4fc_products', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify(body),
  });

  // Try to parse the entity from the response body
  const entity = await parseResponseBody<ProductEntity>(response);
  if (entity) return mapProductEntity(entity);

  // No body — extract the ID from the Location header and fetch the record
  const createdId = extractRecordId(response);
  if (createdId) {
    const created = await getProductById(createdId);
    if (created) return created;
  }

  throw new Error('Failed to retrieve created record — no response body or Location header');
};
```

### Update (PATCH)

Use `If-Match: *` header. Only include fields that are being updated. Refetch after PATCH since it returns no body:

```typescript
export const updateProduct = async (id: string, payload: UpdateProductInput): Promise<Product> => {
  const body: Record<string, unknown> = {};

  if (payload.name !== undefined) body.cr4fc_name = payload.name;
  if (payload.description !== undefined) body.cr4fc_description = payload.description;
  if (payload.price !== undefined) body.cr4fc_price = payload.price;
  if (payload.status !== undefined) body.cr4fc_status = PRODUCT_STATUS[payload.status];
  if (payload.imageUrl !== undefined) body.cr4fc_imageurl = payload.imageUrl;

  // Handle lookup bind/unbind
  if (payload.categoryId !== undefined) {
    if (payload.categoryId) {
      body['cr4fc_Category@odata.bind'] = `/cr4fc_categories(${payload.categoryId})`;
    } else {
      body['cr4fc_Category@odata.bind'] = null; // unbind
    }
  }

  await powerPagesFetch(`/_api/cr4fc_products(${id})`, {
    method: 'PATCH',
    headers: { 'If-Match': '*' },
    body: JSON.stringify(body),
  });

  const updated = await getProductById(id);
  if (!updated) throw new Error('Failed to fetch updated record');
  return updated;
};
```

### Delete (DELETE)

```typescript
export const deleteProduct = async (id: string): Promise<void> => {
  await powerPagesFetch(`/_api/cr4fc_products(${id})`, {
    method: 'DELETE',
  });
};
```

### Many-to-Many Relationship Sync

If the table has M:N relationships via a junction table (e.g., blog posts ↔ tags), implement a sync function that diffs current vs desired associations:

```typescript
export const syncProductTags = async (productId: string, tagIds: string[]): Promise<void> => {
  // 1. Fetch existing junction records
  const existing = await powerPagesFetch<ODataCollectionResponse<{
    cr4fc_product_tagid: string;
    _cr4fc_tag_value: string;
  }>>(
    buildODataUrl('cr4fc_product_tags', {
      '$select': 'cr4fc_product_tagid,_cr4fc_tag_value',
      '$filter': `_cr4fc_product_value eq ${productId}`,
    })
  );
  const existingTagIds = new Set(existing?.value.map(l => l._cr4fc_tag_value) ?? []);
  const targetTagIds = new Set(tagIds);

  // 2. Add new associations
  for (const tagId of targetTagIds) {
    if (!existingTagIds.has(tagId)) {
      await powerPagesFetch('/_api/cr4fc_product_tags', {
        method: 'POST',
        body: JSON.stringify({
          'cr4fc_product@odata.bind': `/cr4fc_products(${productId})`,
          'cr4fc_tag@odata.bind': `/cr4fc_tags(${tagId})`,
        }),
      });
    }
  }

  // 3. Remove obsolete associations
  for (const link of existing?.value ?? []) {
    if (!targetTagIds.has(link._cr4fc_tag_value)) {
      await powerPagesFetch(`/_api/cr4fc_product_tags(${link.cr4fc_product_tagid})`, {
        method: 'DELETE',
      });
    }
  }
};
```

Only create this function if the target table actually has M:N relationships.

### Count Helper

Use `$count=true` with a minimal `$select` for efficient record counting:

```typescript
export const getProductCount = async (filter?: string): Promise<number> => {
  const url = buildODataUrl('cr4fc_products', {
    '$select': 'cr4fc_productid',
    '$filter': filter,
    '$count': 'true',
    '$top': '0', // Don't fetch records, just the count
  });

  const response = await powerPagesFetch<ODataCollectionResponse<ProductEntity>>(url);
  return response?.['@odata.count'] ?? 0;
};
```

### Aggregation Queries (`$apply`)

If the site needs aggregate data (totals, averages, grouped counts), use the OData `$apply` query option. Power Pages Web API supports `$apply` with `groupby`, `aggregate`, and `filter` transformations.

**Count by group:**

```typescript
export const getProductCountByStatus = async (): Promise<Array<{ status: number; statusLabel: string; count: number }>> => {
  const url = buildODataUrl('cr4fc_products', {
    '$apply': 'groupby((cr4fc_status),aggregate($count as count))',
  });

  const response = await powerPagesFetch<ODataCollectionResponse<Record<string, unknown>>>(url);
  return (response?.value ?? []).map(row => ({
    status: row['cr4fc_status'] as number,
    statusLabel: getFormattedValue(row, 'cr4fc_status') ?? String(row['cr4fc_status']),
    count: row['count'] as number,
  }));
};
```

**Sum/average:**

```typescript
export const getProductPriceStats = async (): Promise<{ total: number; avg: number }> => {
  const url = buildODataUrl('cr4fc_products', {
    '$apply': 'aggregate(cr4fc_price with sum as total,cr4fc_price with average as avg)',
  });

  const response = await powerPagesFetch<ODataCollectionResponse<Record<string, unknown>>>(url);
  const row = response?.value?.[0];
  return { total: (row?.['total'] as number) ?? 0, avg: (row?.['avg'] as number) ?? 0 };
};
```

Only create aggregation helpers if the site's UI actually needs them (dashboards, summary cards, charts).

> **LIMITATION: `$apply=groupby` does NOT work on lookup columns.** Grouping by a choice/optionset column works correctly, but grouping by a lookup column (e.g., `groupby((_cr4fc_category_value))`) returns incorrect or empty results. For aggregation on lookup columns, use **FetchXML aggregate** queries instead:
>
> ```typescript
> // Use fetchXml for aggregate queries on lookup columns
> const fetchXml = `<fetch aggregate="true">
>   <entity name="cr4fc_product">
>     <attribute name="cr4fc_categoryid" alias="category" groupby="true" />
>     <attribute name="cr4fc_productid" alias="count" aggregate="count" />
>   </entity>
> </fetch>`;
> const url = buildODataUrl('cr4fc_products', { fetchXml: encodeURIComponent(fetchXml) });
> ```

### File & Image Column Operations

If the target table has **File** or **Image** columns, add download, upload, and delete methods to the service. These use the `fetchFileColumnUrl` and `uploadFileColumn` helpers from the core API client.

**Download** — returns an object URL for the blob, or `null` if no file exists (404):

```typescript
import { fetchFileColumnUrl, uploadFileColumn } from '../shared/powerPagesApi';

export const downloadProductPhoto = async (id: string): Promise<string | null> => {
  return fetchFileColumnUrl('cr4fc_products', id, 'cr4fc_photo');
};
```

**Upload** — sends raw binary via PATCH. Body is `ArrayBuffer`, not JSON:

```typescript
export const uploadProductPhoto = async (
  id: string,
  file: Blob,
  fileName?: string
): Promise<void> => {
  await uploadFileColumn('cr4fc_products', id, 'cr4fc_photo', file, fileName);
};
```

**Delete** — removes the file from the column without deleting the record:

```typescript
export const deleteProductPhoto = async (id: string): Promise<void> => {
  await powerPagesFetch(`/_api/cr4fc_products(${id})/cr4fc_photo`, {
    method: 'DELETE',
    headers: { 'If-Match': '*' },
  });
};
```

Only create these methods if the target table actually has File or Image columns (check the data model manifest for column types `File` or `Image`).

**Common pitfalls with file columns:**

| Mistake | Symptom | Fix |
|---------|---------|-----|
| Using `/$value` on upload URL | `405 Method Not Allowed` | Upload to `/_api/table(id)/column` (no `/$value`) |
| Sending JSON body for upload | `400 Bad Request` | Send `ArrayBuffer` via `file.arrayBuffer()` |
| Missing `If-Match: *` on upload | `412 Precondition Failed` | Add `If-Match: *` header |
| Using `$select` on `/$value` URL | `400 Bad Request` | OData query options are not supported on `/$value` |
| Missing `x-ms-file-name` header | File saved without name/extension | Include `x-ms-file-name` header with filename |
| Using `Accept: application/json` for download | Empty or error response | Use `Accept: */*` for blob downloads |

---

## Framework Hooks (Step 6)

Create framework-specific hooks, composables, or services based on the detected framework (from Step 1.1). These provide the reactive data-fetching layer that components will consume.

### React — Custom Hook

Create in `src/shared/hooks/` or `src/hooks/` (match existing convention):

```typescript
import { useState, useEffect, useCallback } from 'react';

export function useProducts(params?: ListParams) {
  const [data, setData] = useState<PaginatedResult<Product>>({
    items: [],
    totalCount: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async (overrides?: Partial<ListParams>) => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await listProducts({ ...params, ...overrides });
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch data');
    } finally {
      setIsLoading(false);
    }
  }, [params?.pageSize, params?.filter, params?.orderBy]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const fetchNextPage = useCallback(() => {
    if (data.nextLink) fetchData({ nextLink: data.nextLink });
  }, [data.nextLink, fetchData]);

  return { ...data, isLoading, error, refetch: fetchData, fetchNextPage };
}
```

### React — DataverseImage Component

If the table has File or Image columns, create a reusable component for rendering Dataverse images. Handles loading states, fallbacks, and cleanup of object URLs:

```tsx
import { useState, useEffect } from 'react';
import { fetchFileColumnUrl } from '../shared/powerPagesApi';

interface DataverseImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  table: string;        // Entity set name (e.g., 'cr4fc_products')
  recordId: string;     // GUID of the record
  column: string;       // File/image column logical name
  fallbackSrc?: string; // Fallback image URL if no file exists
  hasFile?: boolean;    // Whether the record has a file (skip fetch if false)
}

function DataverseImage({
  table,
  recordId,
  column,
  fallbackSrc = '',
  hasFile = true,
  ...imgProps
}: DataverseImageProps) {
  const [src, setSrc] = useState(fallbackSrc);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!hasFile) {
      if (fallbackSrc) setSrc(fallbackSrc);
      return;
    }

    let active = true;
    const loadImage = async () => {
      setIsLoading(true);
      try {
        const url = await fetchFileColumnUrl(table, recordId, column);
        if (active && url) setSrc(url);
      } catch (error) {
        console.warn('[DataverseImage] Failed to load image:', error);
      } finally {
        if (active) setIsLoading(false);
      }
    };

    loadImage();
    return () => { active = false; };
  }, [table, recordId, column, hasFile, fallbackSrc]);

  return <img src={src} {...imgProps} />;
}
```

Usage:

```tsx
<DataverseImage
  table="cr4fc_products"
  recordId={product.id}
  column="cr4fc_photo"
  fallbackSrc="/images/placeholder.png"
  hasFile={!!product.hasPhoto}
  alt={product.name}
  className="product-image"
/>
```

Only create this component if the table has image columns that need rendering in the UI.
