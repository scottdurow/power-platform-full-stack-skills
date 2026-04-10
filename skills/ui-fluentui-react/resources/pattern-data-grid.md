# DataGrid Pattern

For tabular data, use `DataGrid` (not the v8 `DetailsList`). `DataGrid` supports sorting, selection, row actions, and responsive column sizing.

> **⚠️ CRITICAL: Sorting in business apps is almost ALWAYS server-side (or service-side for in-memory).
> Skip the "Simple Client-Side" example below and go directly to the
> [Server-Paged DataGrid](#non-negotiable-datagrid-with-server-side-paged-data) section.
> The simple example is ONLY for trivial cases where ALL data is loaded into the browser (no pagination).**

## Simple Client-Side DataGrid (All Data Loaded — No Pagination)

This pattern is ONLY appropriate when the DataGrid displays a small, fully-loaded dataset
(e.g., < 50 items, no pagination). **If your grid has pagination, server-side filtering,
or displays a subset of a larger dataset, you MUST use the controlled sort pattern in the
[Server-Paged DataGrid](#non-negotiable-datagrid-with-server-side-paged-data) section instead.**

```tsx
import {
  DataGrid,
  DataGridHeader,
  DataGridHeaderCell,
  DataGridBody,
  DataGridRow,
  DataGridCell,
  TableColumnDefinition,
  createTableColumn,
  TableCellLayout,
  Button,
  makeStyles,
  tokens,
} from "@fluentui/react-components";
import { EditRegular, DeleteRegular } from "@fluentui/react-icons";

const useStyles = makeStyles({
  grid: {
    minWidth: "500px",
  },
});

interface Todo {
  id: string;
  title: string;
  status: string;
  dueDate: Date | null;
}

const columns: TableColumnDefinition<Todo>[] = [
  createTableColumn<Todo>({
    columnId: "title",
    compare: (a, b) => a.title.localeCompare(b.title),
    renderHeaderCell: () => "Title",
    renderCell: (item) => (
      <TableCellLayout>
        {item.title}
      </TableCellLayout>
    ),
  }),
  createTableColumn<Todo>({
    columnId: "status",
    compare: (a, b) => a.status.localeCompare(b.status),
    renderHeaderCell: () => "Status",
    renderCell: (item) => (
      <TableCellLayout>
        {item.status}
      </TableCellLayout>
    ),
  }),
  createTableColumn<Todo>({
    columnId: "dueDate",
    compare: (a, b) => (a.dueDate?.getTime() ?? 0) - (b.dueDate?.getTime() ?? 0),
    renderHeaderCell: () => "Due Date",
    renderCell: (item) => (
      <TableCellLayout>
        {item.dueDate?.toLocaleDateString() ?? "—"}
      </TableCellLayout>
    ),
  }),
  createTableColumn<Todo>({
    columnId: "actions",
    renderHeaderCell: () => "Actions",
    renderCell: (item) => (
      <>
        <Button icon={<EditRegular />} appearance="subtle" aria-label="Edit" />
        <Button icon={<DeleteRegular />} appearance="subtle" aria-label="Delete" />
      </>
    ),
  }),
];

export const TodoTable = ({ items }: { items: Todo[] }) => {
  const styles = useStyles();

  return (
    <DataGrid
      items={items}
      columns={columns}
      sortable
      selectionMode="multiselect"
      getRowId={(item) => item.id}
      className={styles.grid}
    >
      <DataGridHeader>
        <DataGridRow>
          {({ renderHeaderCell }) => (
            <DataGridHeaderCell>{renderHeaderCell()}</DataGridHeaderCell>
          )}
        </DataGridRow>
      </DataGridHeader>
      <DataGridBody<Todo>>
        {({ item, rowId }) => (
          <DataGridRow<Todo> key={rowId}>
            {({ renderCell }) => (
              <DataGridCell>{renderCell(item)}</DataGridCell>
            )}
          </DataGridRow>
        )}
      </DataGridBody>
    </DataGrid>
  );
};
```

**DataGrid rules:**

- Define columns with `createTableColumn<T>()` for type safety
- Provide `compare` function for sortable columns (client-side only grids)
- **`getRowId` MUST return a stable unique identifier** (e.g., `item.id`). Without it, DataGrid uses array index — causing flicker, lost selection state, and re-renders on every state change
- `selectionMode`: `"single"`, `"multiselect"`, or omit for no selection
- Use `TableCellLayout` inside cells for consistent padding and truncation
- For row actions, add an "actions" column with icon buttons
- **`compare` function MUST declare parameters for sort to work.** DataGrid's internal `isColumnSortable()` checks `column.compare.length > 0` — JavaScript's `Function.length` counts *declared parameters*. An arrow function `() => 0` has length 0 and silently disables sorting (no error, no sort arrows, header renders as `<div>` instead of `<button>`). Always declare two parameters: `compare: (_a: T, _b: T) => a.field.localeCompare(b.field)`. For server-side sorting where compare is never called, use `compare: (_a: T, _b: T) => 0` — the params make `length === 2` which passes the check
- **Column headers are compound elements** (button + resize separator). When programmatically clicking headers (automation/testing), target the `<button>` inside `columnheader`, not the `columnheader` itself
- **Sticky header cells need individual `backgroundColor`** — `DataGridHeaderCell` is transparent by default. Setting background only on `DataGridHeader` row leaves transparent gaps where scrolled content shows through. Apply `backgroundColor: tokens.colorNeutralBackground2` to each `DataGridHeaderCell`

### Column Sizing Configuration

Always define `columnSizingOptions` with `minWidth` and `idealWidth` for every column.
Without this, columns may shrink to zero or overflow unpredictably:

```tsx
const columnSizingOptions = {
  ref: { minWidth: 80, idealWidth: 100 },
  title: { minWidth: 180, idealWidth: 260 },
  location: { minWidth: 120, idealWidth: 180 },
  price: { minWidth: 100, idealWidth: 130 },
  status: { minWidth: 90, idealWidth: 120 },
};

<DataGrid
  resizableColumns
  columnSizingOptions={columnSizingOptions}
  style={{ minWidth: "700px" }}  // Prevent columns from collapsing below usable widths
  ...
/>
```

**Rule:** Every `<DataGrid>` with `resizableColumns` MUST define `columnSizingOptions`.
The grid container MUST have `overflowX: "auto"` to handle horizontal overflow.

---

## NON-NEGOTIABLE: DataGrid with Server-Side Paged Data

When a DataGrid displays data from a `PagedResult<T>` (server-paginated) — or ANY data
fetched via a service hook (including in-memory services) — the following rules are
MANDATORY. These prevent bugs where sorting/filtering only affects the visible page
rather than the full dataset.

> **This section applies to ALL business app DataGrids.** Even with in-memory services,
> the service layer handles sorting/filtering/paging. The DataGrid is a dumb renderer.

### Controlled Sort State

DataGrid's built-in sorting (via `compare` functions) sorts ONLY the items array it
receives. When the data is a page of 25 from a 10,000-row dataset, this produces
**wrong results**. The sort MUST be controlled and trigger a service re-fetch.

```tsx
const [sortColumn, setSortColumn] = useState("name");
const [sortDirection, setSortDirection] = useState<"ascending" | "descending">("ascending");

// Sort params go into the query key → triggers re-fetch on change
const { data, isFetching } = useQuery({
  queryKey: ["entities", filters, page, pageSize, sortColumn, sortDirection],
  queryFn: () => service.list(filters, page, pageSize, sortColumn, sortDirection),
});

<DataGrid
  sortable
  sortState={{ sortColumn, sortDirection }}
  onSortChange={(_, state) => {
    setSortColumn(String(state.sortColumn));
    setSortDirection(state.sortDirection);
    setCurrentPage(1);  // ALWAYS reset page on sort change
  }}
  items={data?.items ?? []}
  columns={columns}
  getRowId={(item) => item.id}
>
```

### Column Sort Map

The UI column IDs may differ from the server's column names. Map them:

```typescript
const SORT_MAP: Record<string, string> = {
  title: "zava_name",
  location: "zava_city",
  price: "zava_price",
  status: "statuscode",
  createdOn: "createdon",
};

// In the service implementation:
const serverColumn = SORT_MAP[sortColumn] ?? "zava_name";
const orderby = `${serverColumn} ${sortDirection}`;
```

### NON-NEGOTIABLE: Sorting Anti-Patterns

These are BUGS. Never do any of the following:

```tsx
// ❌ BUG 1: Ignoring sortDirection from the callback
// The callback provides the correct direction — NEVER derive it from local toggle logic
onSortChange={(_, d) => {
  if (d.sortColumn) handleSort(d.sortColumn as string);  // BAD — ignores d.sortDirection
}}

// ✅ CORRECT: Use BOTH sortColumn AND sortDirection from the callback
onSortChange={(_, state) => {
  setSortColumn(String(state.sortColumn));
  setSortDirection(state.sortDirection);  // Use the callback's direction, not a toggle
  setCurrentPage(1);
}}
```

```tsx
// ❌ BUG 2: Uncontrolled sort state — visual arrows drift from actual sort
<DataGrid sortable>  // No sortState prop — grid tracks its own sort independently

// ✅ CORRECT: Always use controlled sortState
<DataGrid sortable sortState={{ sortColumn, sortDirection }}>
```

```tsx
// ❌ BUG 3: Using columnId directly as service field name without mapping
const serverField = sortColumn;  // Fragile — breaks if column is renamed or computed

// ✅ CORRECT: Use a SORT_MAP to decouple UI column IDs from service field names
const SORT_MAP: Record<string, string> = { title: "name", postedDate: "posted_date" };
const serverField = SORT_MAP[sortColumn] ?? "name";
```

### Loading Overlay (Not Spinner Replacement)

When re-fetching data (sort/filter/page change), show an overlay OVER the current
data. Do NOT replace the grid with a spinner — that causes layout shift:

```tsx
<div className={styles.gridContainer}>
  {isFetching && !isLoading && (
    <div className={styles.overlay}>
      <Spinner />
    </div>
  )}
  <DataGrid ... />
</div>
```

Use `isFetching` (true on every fetch) not `isLoading` (true only on first load).

The overlay background MUST be theme-aware. Do NOT hardcode `rgba(255,255,255,0.6)` —
it creates a white flash in dark mode:

```tsx
gridOverlay: {
  position: "absolute",
  inset: "0",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  backgroundColor: tokens.colorNeutralBackgroundAlpha,
  // Fallback if token is unavailable: use theme-adaptive opacity
  // backgroundColor: "color-mix(in srgb, var(--colorNeutralBackground1) 70%, transparent)",
  zIndex: 3,
},
```

### Page Layout Structure

The list screen MUST follow this flex layout:

```
page (flex column, overflow: hidden)
├── pageHeader (flexShrink: 0) — title, search, filters
├── gridContainer (flexGrow: 1, minHeight: 0, overflow: auto, position: relative) — DataGrid + overlay
└── pagination (flexShrink: 0) — always visible at bottom
```

**Pagination is a SIBLING of gridContainer, never a child.**
Pagination inside the scroll container scrolls away with content and becomes invisible.

**`minHeight: 0` on gridContainer is CRITICAL** — without it, the container's min-height
defaults to `auto` (its content height), preventing it from shrinking. The scrollbar
never appears and content pushes everything else off-screen.

**`overflow: hidden` on the page container** prevents content from escaping the page
bounds and pushing the overall app layout (LeftNav footer, pagination) off-screen.

### Full Example: Server-Paged Entity List

```tsx
export function EntityListScreen() {
  const [filters, setFilters] = useState<Filters>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [sortColumn, setSortColumn] = useState("name");
  const [sortDirection, setSortDirection] = useState<"ascending" | "descending">("ascending");

  const serverSortDir = sortDirection === "ascending" ? "asc" : "desc";
  const { data, isLoading, isFetching } = useEntities(
    filters, currentPage, pageSize, sortColumn, serverSortDir
  );

  // CRITICAL: keepPreviousData prevents grid flash during page/sort/filter changes
  // This is configured in the React Query hook (see ioc-development-pattern skill)
  // useEntities() must pass { placeholderData: keepPreviousData } to useQuery()

  const handleSortChange = useCallback((_, state) => {
    if (state.sortColumn) setSortColumn(String(state.sortColumn));
    if (state.sortDirection) setSortDirection(state.sortDirection);
    setCurrentPage(1);  // Reset on sort change
  }, []);

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <Title2>Entities</Title2>
        <FilterBar filters={filters} onChange={(f) => { setFilters(f); setCurrentPage(1); }} />
      </div>
      <div className={styles.gridContainer}>
        {isFetching && !isLoading && <div className={styles.overlay}><Spinner /></div>}
        <DataGrid
          items={data?.items ?? []}
          columns={columns}
          sortable
          sortState={{ sortColumn, sortDirection }}
          onSortChange={handleSortChange}
          getRowId={(item) => item.id}
        >
          <DataGridHeader className={styles.stickyHeader}>
            <DataGridRow>
              {({ renderHeaderCell }) => (
                <DataGridHeaderCell className={styles.headerCell}>
                  {renderHeaderCell()}
                </DataGridHeaderCell>
              )}
            </DataGridRow>
          </DataGridHeader>
          <DataGridBody>
            {({ item, rowId }) => (
              <DataGridRow key={rowId} className={styles.clickableRow}>
                {({ renderCell }) => (
                  <DataGridCell>{renderCell(item)}</DataGridCell>
                )}
              </DataGridRow>
            )}
          </DataGridBody>
        </DataGrid>
      </div>
      <Pagination
        currentPage={currentPage}
        pageSize={pageSize}
        totalCount={data?.totalCount ?? 0}
        onPageChange={setCurrentPage}
        onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); }}
      />
    </div>
  );
}
```
