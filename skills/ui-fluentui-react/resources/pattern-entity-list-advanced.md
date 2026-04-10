````markdown
# Advanced Entity List

## Contents

- [EntityListView — Full Page Component](#entitylistview--full-page-component)
- [CSV Export Utility](#csv-export-utility)
- [Usage Example](#usage-example)
- [Rules](#rules)
An MDA-style entity list view with view selector, edit-columns Drawer, edit-filters Drawer, inline editing, column resizing, pagination, CSV export, and optional chart panel.

## EntityListView — Full Page Component

```tsx
import { useState, useMemo, useCallback, type ReactNode } from "react";
import {
  makeStyles,
  tokens,
  Button,
  Input,
  Menu,
  MenuTrigger,
  MenuPopover,
  MenuList,
  MenuItem,
  MenuDivider,
  Spinner,
  Text,
  Badge,
  Toolbar,
  ToolbarButton,
  DataGrid,
  DataGridHeader,
  DataGridRow,
  DataGridHeaderCell,
  DataGridBody,
  DataGridCell,
  createTableColumn,
  type TableColumnDefinition,
  OverlayDrawer,
  DrawerHeader,
  DrawerHeaderTitle,
  DrawerBody,
  Checkbox,
  Divider,
  Select,
  Tooltip,
} from "@fluentui/react-components";
import {
  SearchRegular,
  FilterRegular,
  ColumnTripleRegular,
  ArrowExportRegular,
  AddRegular,
  DeleteRegular,
  EditRegular,
  ChevronLeftRegular,
  ChevronRightRegular,
  ArrowSortRegular,
  DismissRegular,
  ChartMultipleRegular,
} from "@fluentui/react-icons";

const useStyles = makeStyles({
  page: {
    display: "flex",
    flexDirection: "column",
    flex: 1,
    overflow: "hidden",
  },
  toolbar: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalXL}`,
    borderBottom: `1px solid ${tokens.colorNeutralStroke1}`,
    gap: tokens.spacingHorizontalM,
    flexWrap: "wrap",
  },
  toolbarLeft: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
  },
  toolbarRight: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
  },
  search: { width: "240px" },
  activeFilters: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
    flexWrap: "wrap",
    paddingLeft: tokens.spacingHorizontalXL,
    paddingRight: tokens.spacingHorizontalXL,
    paddingBottom: tokens.spacingVerticalS,
  },
  filterChip: {
    display: "inline-flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalXXS,
    padding: `${tokens.spacingVerticalXXS} ${tokens.spacingHorizontalS}`,
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorBrandBackground2,
    color: tokens.colorBrandForeground2,
    fontSize: tokens.fontSizeBase200,
    cursor: "pointer",
  },
  body: {
    flex: 1,
    overflow: "auto",
    padding: `0 ${tokens.spacingHorizontalXL}`,
  },
  emptyState: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    padding: tokens.spacingVerticalXXL,
    gap: tokens.spacingVerticalM,
    color: tokens.colorNeutralForeground3,
  },
  pagination: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalXL}`,
    borderTop: `1px solid ${tokens.colorNeutralStroke1}`,
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground3,
  },
  pageControls: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
  },
  /* Chart panel */
  chartPanel: {
    borderBottom: `1px solid ${tokens.colorNeutralStroke1}`,
    padding: tokens.spacingHorizontalXL,
    maxHeight: "300px",
  },
  /* Drawer styles */
  drawerSection: {
    marginBottom: tokens.spacingVerticalL,
  },
  drawerItem: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: `${tokens.spacingVerticalXS} 0`,
  },
});

// --- Types ---

interface ViewDef {
  key: string;
  label: string;
}

interface ColumnDef<T> {
  key: string;
  label: string;
  visible?: boolean;
  sortable?: boolean;
  render?: (item: T) => ReactNode;
}

interface FilterDef {
  key: string;
  label: string;
  type: "text" | "select" | "date" | "boolean";
  options?: Array<{ key: string; label: string }>;
  value?: string;
}

interface EntityListViewProps<T extends { id: string }> {
  entityName: string;
  items: T[];
  columns: ColumnDef<T>[];
  isLoading?: boolean;
  totalCount?: number;
  /** Views (saved queries) */
  views?: ViewDef[];
  activeView?: string;
  onViewChange?: (viewKey: string) => void;
  /** Filters */
  filters?: FilterDef[];
  activeFilters?: Record<string, string>;
  onFilterChange?: (filters: Record<string, string>) => void;
  /** Pagination */
  page?: number;
  pageSize?: number;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  /** Search */
  searchQuery?: string;
  onSearch?: (query: string) => void;
  /** Actions */
  onAdd?: () => void;
  onDelete?: (items: T[]) => void;
  onExport?: () => void;
  onRowClick?: (item: T) => void;
  /** Optional chart panel */
  chartPanel?: ReactNode;
}

export function EntityListView<T extends { id: string }>(
  props: EntityListViewProps<T>,
) {
  const {
    entityName,
    items,
    columns: initialColumns,
    isLoading,
    totalCount,
    views,
    activeView,
    onViewChange,
    filters,
    activeFilters = {},
    onFilterChange,
    page = 1,
    pageSize = 50,
    onPageChange,
    onPageSizeChange,
    searchQuery = "",
    onSearch,
    onAdd,
    onDelete,
    onExport,
    onRowClick,
    chartPanel,
  } = props;
  const styles = useStyles();

  const [columnsDrawerOpen, setColumnsDrawerOpen] = useState(false);
  const [filtersDrawerOpen, setFiltersDrawerOpen] = useState(false);
  const [chartOpen, setChartOpen] = useState(false);
  const [visibleColumns, setVisibleColumns] = useState<Set<string>>(
    new Set(initialColumns.filter((c) => c.visible !== false).map((c) => c.key)),
  );
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [localFilters, setLocalFilters] = useState<Record<string, string>>(activeFilters);

  const displayedColumns = initialColumns.filter((c) => visibleColumns.has(c.key));

  const gridColumns: TableColumnDefinition<T>[] = useMemo(
    () =>
      displayedColumns.map((col) =>
        createTableColumn<T>({
          columnId: col.key,
          renderHeaderCell: () => col.label,
          renderCell: (item) =>
            col.render
              ? col.render(item)
              : String((item as Record<string, unknown>)[col.key] ?? ""),
          compare: col.sortable
            ? (a, b) => {
                const aVal = String((a as Record<string, unknown>)[col.key] ?? "");
                const bVal = String((b as Record<string, unknown>)[col.key] ?? "");
                return aVal.localeCompare(bVal);
              }
            : undefined,
        }),
      ),
    [displayedColumns],
  );

  const activeFilterEntries = Object.entries(activeFilters).filter(
    ([, v]) => v !== "" && v !== undefined,
  );

  const totalPages = totalCount
    ? Math.ceil(totalCount / pageSize)
    : 1;

  return (
    <div className={styles.page}>
      {/* Toolbar */}
      <div className={styles.toolbar}>
        <div className={styles.toolbarLeft}>
          <Text size={400} weight="semibold">
            {entityName}
          </Text>
          {views && views.length > 1 && (
            <Menu>
              <MenuTrigger disableButtonEnhancement>
                <Button size="small" appearance="subtle">
                  {views.find((v) => v.key === activeView)?.label ?? "All"} ▾
                </Button>
              </MenuTrigger>
              <MenuPopover>
                <MenuList>
                  {views.map((v) => (
                    <MenuItem key={v.key} onClick={() => onViewChange?.(v.key)}>
                      {v.label}
                    </MenuItem>
                  ))}
                </MenuList>
              </MenuPopover>
            </Menu>
          )}
          {onSearch && (
            <Input
              className={styles.search}
              size="small"
              value={searchQuery}
              onChange={(_, d) => onSearch(d.value)}
              placeholder={`Search ${entityName.toLowerCase()}...`}
              contentAfter={<SearchRegular />}
            />
          )}
        </div>
        <div className={styles.toolbarRight}>
          {onAdd && (
            <Button size="small" icon={<AddRegular />} appearance="primary" onClick={onAdd}>
              New
            </Button>
          )}
          {onDelete && selectedItems.size > 0 && (
            <Button
              size="small"
              icon={<DeleteRegular />}
              appearance="subtle"
              onClick={() => {
                const selected = items.filter((i) => selectedItems.has(i.id));
                onDelete(selected);
              }}
            >
              Delete ({selectedItems.size})
            </Button>
          )}
          {filters && (
            <Tooltip content="Edit Filters" relationship="label">
              <Button
                size="small"
                icon={<FilterRegular />}
                appearance="subtle"
                onClick={() => setFiltersDrawerOpen(true)}
              >
                {activeFilterEntries.length > 0
                  ? `Filters (${activeFilterEntries.length})`
                  : "Filter"}
              </Button>
            </Tooltip>
          )}
          <Tooltip content="Edit Columns" relationship="label">
            <Button
              size="small"
              icon={<ColumnTripleRegular />}
              appearance="subtle"
              onClick={() => setColumnsDrawerOpen(true)}
            />
          </Tooltip>
          {chartPanel && (
            <Tooltip content="Show Chart" relationship="label">
              <Button
                size="small"
                icon={<ChartMultipleRegular />}
                appearance={chartOpen ? "primary" : "subtle"}
                onClick={() => setChartOpen((v) => !v)}
              />
            </Tooltip>
          )}
          {onExport && (
            <Tooltip content="Export to CSV" relationship="label">
              <Button
                size="small"
                icon={<ArrowExportRegular />}
                appearance="subtle"
                onClick={onExport}
              />
            </Tooltip>
          )}
        </div>
      </div>

      {/* Active filter chips */}
      {activeFilterEntries.length > 0 && (
        <div className={styles.activeFilters}>
          {activeFilterEntries.map(([key, val]) => {
            const filterDef = filters?.find((f) => f.key === key);
            return (
              <span
                key={key}
                className={styles.filterChip}
                onClick={() => {
                  const next = { ...activeFilters };
                  delete next[key];
                  onFilterChange?.(next);
                }}
              >
                {filterDef?.label ?? key}: {val}{" "}
                <DismissRegular fontSize={10} />
              </span>
            );
          })}
        </div>
      )}

      {/* Chart panel */}
      {chartOpen && chartPanel && (
        <div className={styles.chartPanel}>{chartPanel}</div>
      )}

      {/* Data grid */}
      <div className={styles.body}>
        {isLoading ? (
          <Spinner label={`Loading ${entityName.toLowerCase()}...`} />
        ) : items.length === 0 ? (
          <div className={styles.emptyState}>
            <Text size={400}>No {entityName.toLowerCase()} found</Text>
            {onAdd && (
              <Button icon={<AddRegular />} onClick={onAdd}>
                Create New
              </Button>
            )}
          </div>
        ) : (
          <DataGrid
            items={items}
            columns={gridColumns}
            getRowId={(item) => item.id}
            sortable
            selectionMode="multiselect"
            selectedItems={selectedItems}
            onSelectionChange={(_, data) =>
              setSelectedItems(data.selectedItems as Set<string>)
            }
          >
            <DataGridHeader>
              <DataGridRow>
                {({ renderHeaderCell }) => (
                  <DataGridHeaderCell>{renderHeaderCell()}</DataGridHeaderCell>
                )}
              </DataGridRow>
            </DataGridHeader>
            <DataGridBody<T>>
              {({ item, rowId }) => (
                <DataGridRow<T>
                  key={rowId}
                  onClick={() => onRowClick?.(item)}
                  style={{ cursor: onRowClick ? "pointer" : undefined }}
                >
                  {({ renderCell }) => (
                    <DataGridCell>{renderCell(item)}</DataGridCell>
                  )}
                </DataGridRow>
              )}
            </DataGridBody>
          </DataGrid>
        )}
      </div>

      {/* Pagination */}
      {totalCount != null && (
        <div className={styles.pagination}>
          <span>
            {items.length === 0
              ? "No records"
              : `${(page - 1) * pageSize + 1}–${Math.min(
                  page * pageSize,
                  totalCount,
                )} of ${totalCount}`}
          </span>
          <div className={styles.pageControls}>
            <Select
              size="small"
              value={String(pageSize)}
              onChange={(_, d) => onPageSizeChange?.(Number(d.value))}
            >
              <option value="25">25 per page</option>
              <option value="50">50 per page</option>
              <option value="100">100 per page</option>
              <option value="250">250 per page</option>
            </Select>
            <Button
              size="small"
              icon={<ChevronLeftRegular />}
              appearance="subtle"
              disabled={page <= 1}
              onClick={() => onPageChange?.(page - 1)}
              aria-label="Previous page"
            />
            <Text size={200}>
              Page {page} of {totalPages}
            </Text>
            <Button
              size="small"
              icon={<ChevronRightRegular />}
              appearance="subtle"
              disabled={page >= totalPages}
              onClick={() => onPageChange?.(page + 1)}
              aria-label="Next page"
            />
          </div>
        </div>
      )}

      {/* Edit Columns Drawer */}
      <OverlayDrawer
        open={columnsDrawerOpen}
        onOpenChange={(_, d) => setColumnsDrawerOpen(d.open)}
        position="end"
        size="small"
      >
        <DrawerHeader>
          <DrawerHeaderTitle
            action={
              <Button
                icon={<DismissRegular />}
                appearance="subtle"
                onClick={() => setColumnsDrawerOpen(false)}
                aria-label="Close"
              />
            }
          >
            Edit Columns
          </DrawerHeaderTitle>
        </DrawerHeader>
        <DrawerBody>
          {initialColumns.map((col) => (
            <div key={col.key} className={styles.drawerItem}>
              <Checkbox
                label={col.label}
                checked={visibleColumns.has(col.key)}
                onChange={(_, d) => {
                  setVisibleColumns((prev) => {
                    const next = new Set(prev);
                    if (d.checked) next.add(col.key);
                    else next.delete(col.key);
                    return next;
                  });
                }}
              />
            </div>
          ))}
        </DrawerBody>
      </OverlayDrawer>

      {/* Edit Filters Drawer */}
      {filters && (
        <OverlayDrawer
          open={filtersDrawerOpen}
          onOpenChange={(_, d) => setFiltersDrawerOpen(d.open)}
          position="end"
          size="small"
        >
          <DrawerHeader>
            <DrawerHeaderTitle
              action={
                <Button
                  icon={<DismissRegular />}
                  appearance="subtle"
                  onClick={() => setFiltersDrawerOpen(false)}
                  aria-label="Close"
                />
              }
            >
              Edit Filters
            </DrawerHeaderTitle>
          </DrawerHeader>
          <DrawerBody>
            {filters.map((f) => (
              <div key={f.key} className={styles.drawerSection}>
                <Text weight="semibold" size={200}>
                  {f.label}
                </Text>
                {f.type === "select" && f.options ? (
                  <Select
                    value={localFilters[f.key] ?? ""}
                    onChange={(_, d) =>
                      setLocalFilters((prev) => ({
                        ...prev,
                        [f.key]: d.value,
                      }))
                    }
                  >
                    <option value="">All</option>
                    {f.options.map((o) => (
                      <option key={o.key} value={o.key}>
                        {o.label}
                      </option>
                    ))}
                  </Select>
                ) : f.type === "boolean" ? (
                  <Checkbox
                    checked={localFilters[f.key] === "true"}
                    onChange={(_, d) =>
                      setLocalFilters((prev) => ({
                        ...prev,
                        [f.key]: d.checked ? "true" : "",
                      }))
                    }
                    label={f.label}
                  />
                ) : (
                  <Input
                    type={f.type === "date" ? "date" : "text"}
                    value={localFilters[f.key] ?? ""}
                    onChange={(_, d) =>
                      setLocalFilters((prev) => ({
                        ...prev,
                        [f.key]: d.value,
                      }))
                    }
                    size="small"
                  />
                )}
              </div>
            ))}
            <Divider />
            <div style={{ display: "flex", gap: tokens.spacingHorizontalS, marginTop: tokens.spacingVerticalM }}>
              <Button
                appearance="primary"
                onClick={() => {
                  onFilterChange?.(localFilters);
                  setFiltersDrawerOpen(false);
                }}
              >
                Apply
              </Button>
              <Button
                appearance="secondary"
                onClick={() => {
                  setLocalFilters({});
                  onFilterChange?.({});
                  setFiltersDrawerOpen(false);
                }}
              >
                Clear All
              </Button>
            </div>
          </DrawerBody>
        </OverlayDrawer>
      )}
    </div>
  );
}
```

---

## CSV Export Utility

```ts
/**
 * Export visible columns from items to a CSV file and trigger download.
 */
export function exportToCsv<T extends Record<string, unknown>>(
  filename: string,
  items: T[],
  columns: Array<{ key: string; label: string }>,
): void {
  const header = columns.map((c) => `"${c.label}"`).join(",");
  const rows = items.map((item) =>
    columns
      .map((c) => {
        const val = String(item[c.key] ?? "").replace(/"/g, '""');
        return `"${val}"`;
      })
      .join(","),
  );
  const csv = [header, ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
```

---

## Usage Example

```tsx
import { EntityListView } from "@/components/views/EntityListView";
import { exportToCsv } from "@/utils/exportToCsv";

export function ProjectsListPage() {
  const navigate = useNavigate();
  // ... React Query, state, etc.

  return (
    <EntityListView
      entityName="Projects"
      items={projects}
      isLoading={isLoading}
      totalCount={totalCount}
      columns={[
        { key: "name", label: "Project Name", sortable: true, visible: true },
        { key: "status", label: "Status", sortable: true, visible: true,
          render: (item) => <Badge color={statusColors[item.status]}>{item.status}</Badge> },
        { key: "owner", label: "Owner", sortable: true, visible: true },
        { key: "startDate", label: "Start Date", sortable: true, visible: true },
        { key: "budget", label: "Budget", visible: false },
      ]}
      views={[
        { key: "active", label: "Active Projects" },
        { key: "completed", label: "Completed" },
        { key: "all", label: "All Projects" },
      ]}
      activeView={activeView}
      onViewChange={setActiveView}
      filters={[
        { key: "status", label: "Status", type: "select",
          options: [{ key: "Active", label: "Active" }, { key: "Completed", label: "Completed" }] },
        { key: "owner", label: "Owner", type: "text" },
      ]}
      activeFilters={activeFilters}
      onFilterChange={setActiveFilters}
      page={page}
      pageSize={pageSize}
      onPageChange={setPage}
      onPageSizeChange={setPageSize}
      searchQuery={search}
      onSearch={setSearch}
      onAdd={() => navigate("/projects/new")}
      onDelete={(items) => bulkDelete(items.map((i) => i.id))}
      onExport={() => exportToCsv("projects.csv", projects, visibleColumns)}
      onRowClick={(item) => navigate(`/projects/${item.id}`)}
    />
  );
}
```

---

## Rules

- **Use Fluent `DataGrid`** — never raw `<table>` elements
- **Use Fluent `OverlayDrawer`** for edit-columns and edit-filters panels — not custom sidebars
- **Use Fluent `Menu`** for view selector — not custom dropdown
- **Pagination** — always show record range, total count, and page size selector
- **Filter chips** — display active filters as dismissible chips above the grid
- **Column visibility** — toggle via Drawer with `Checkbox` per column
- **Multiselect** — use DataGrid `selectionMode="multiselect"` for bulk actions
- **Empty state** — show a centered message with a "Create New" CTA
- **Export** — CSV export with proper quoting and escaping
- Use `tokens.*` for all colors, spacing, typography — no hardcoded values

---

## NON-NEGOTIABLE: URL Search Params for Filters

List screens MUST read initial filter values from URL search params.
This enables: dashboard KPI → filtered list navigation, browser back/forward
preserving filters, and shareable filtered URLs.

```tsx
import { useSearchParams } from "react-router-dom";

const [searchParams] = useSearchParams();
const [filters, setFilters] = useState<Filters>(() => ({
  status: (searchParams.get("status") as Status) ?? undefined,
}));
```

**Rule:** `useState` alone loses filters on back/forward navigation. Always initialize
from `useSearchParams()`. See `pattern-list-detail.md` → "Dashboard KPI Cards" for the
navigation source.

---

## URL Search Params for View Mode

When a screen has multiple view modes (list/calendar, grid/card), persist the active
view in URL search params — not just `useState`:

```tsx
const [searchParams, setSearchParams] = useSearchParams();
const viewMode = searchParams.get("view") === "calendar" ? "calendar" : "list";

const setViewMode = (mode: "list" | "calendar") => {
  setSearchParams(prev => {
    const next = new URLSearchParams(prev);
    if (mode === "calendar") next.set("view", "calendar");
    else next.delete("view");
    return next;
  }, { replace: true });
};
```

**Rule:** Any user-selectable view mode MUST be in URL search params for
deep-linking, browser back/forward, and shared URLs.

````
