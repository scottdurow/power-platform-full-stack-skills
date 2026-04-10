````markdown
# Lookup Field

## Contents

- [LookupField — Inline Component](#lookupfield--inline-component)
- [LookupModal — Advanced Search Dialog](#lookupmodal--advanced-search-dialog)
- [Dataverse `@odata.bind` Pattern](#dataverse-odatabind-pattern)
- [Scheduling Conflict Detection Pattern](#scheduling-conflict-detection-pattern)
- [Usage Example](#usage-example)
- [Rules](#rules)
An MDA-style lookup field with inline debounced search, popover results dropdown, advanced search modal, clear/open/navigate actions, and `@odata.bind` integration for Dataverse.

## LookupField — Inline Component

```tsx
import { useState, useRef, useCallback, type ReactNode } from "react";
import {
  makeStyles,
  mergeClasses,
  tokens,
  Input,
  Button,
  Popover,
  PopoverSurface,
  PopoverTrigger,
  Spinner,
  Text,
  Tooltip,
} from "@fluentui/react-components";
import {
  SearchRegular,
  DismissRegular,
  OpenRegular,
  ChevronDownRegular,
} from "@fluentui/react-icons";

const useStyles = makeStyles({
  root: {
    position: "relative",
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalXXS,
  },
  label: {
    fontSize: tokens.fontSizeBase200,
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorNeutralForeground1,
  },
  required: { color: tokens.colorPaletteRedForeground1 },
  inputGroup: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalXXS,
  },
  input: { flex: 1 },
  selectedValue: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
    padding: `${tokens.spacingVerticalXS} ${tokens.spacingHorizontalS}`,
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground3,
    cursor: "pointer",
    flex: 1,
    ":hover": {
      backgroundColor: tokens.colorNeutralBackground3Hover,
      textDecoration: "underline",
    },
  },
  popoverSurface: {
    width: "320px",
    maxHeight: "300px",
    overflowY: "auto",
    padding: 0,
  },
  resultItem: {
    display: "flex",
    flexDirection: "column",
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalM}`,
    cursor: "pointer",
    ":hover": { backgroundColor: tokens.colorNeutralBackground1Hover },
  },
  resultItemActive: {
    backgroundColor: tokens.colorBrandBackground2,
  },
  resultName: {
    fontSize: tokens.fontSizeBase300,
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorNeutralForeground1,
  },
  resultSecondary: {
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground3,
  },
  empty: {
    padding: tokens.spacingHorizontalL,
    textAlign: "center",
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  footer: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    borderTop: `1px solid ${tokens.colorNeutralStroke1}`,
    padding: `${tokens.spacingVerticalXS} ${tokens.spacingHorizontalM}`,
  },
  footerLink: {
    cursor: "pointer",
    color: tokens.colorBrandForeground1,
    fontSize: tokens.fontSizeBase200,
    ":hover": { textDecoration: "underline" },
  },
});

interface LookupResult {
  id: string;
  name: string;
  /** Secondary text (e.g., email, account name) */
  secondaryText?: string;
  /** Entity logical name when searching across multiple tables */
  entityType?: string;
  icon?: ReactNode;
}

interface LookupFieldProps {
  label: string;
  required?: boolean;
  value?: LookupResult | null;
  /** Debounced search handler — must return results */
  onSearch: (query: string) => Promise<LookupResult[]>;
  onChange: (value: LookupResult | null) => void;
  /** Called when user clicks the selected value to navigate */
  onNavigate?: (value: LookupResult) => void;
  /** Advanced search callback — opens a modal */
  onAdvancedSearch?: () => void;
  placeholder?: string;
  disabled?: boolean;
  /** Debounce delay in ms (default 300) */
  debounceMs?: number;
  /** Target entity name(s) for multi-table lookup */
  targetEntities?: string[];
}

export function LookupField(props: LookupFieldProps) {
  const {
    label,
    required,
    value,
    onSearch,
    onChange,
    onNavigate,
    onAdvancedSearch,
    placeholder = "Search...",
    disabled,
    debounceMs = 300,
  } = props;
  const styles = useStyles();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<LookupResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  const handleInputChange = useCallback(
    (newQuery: string) => {
      setQuery(newQuery);
      setActiveIndex(-1);
      if (debounceRef.current) clearTimeout(debounceRef.current);

      if (newQuery.length < 2) {
        setResults([]);
        setOpen(false);
        return;
      }

      debounceRef.current = setTimeout(async () => {
        setLoading(true);
        try {
          const data = await onSearch(newQuery);
          setResults(data);
          setOpen(data.length > 0);
        } finally {
          setLoading(false);
        }
      }, debounceMs);
    },
    [onSearch, debounceMs],
  );

  const handleSelect = (item: LookupResult) => {
    onChange(item);
    setQuery("");
    setResults([]);
    setOpen(false);
  };

  const handleClear = () => {
    onChange(null);
    setQuery("");
    setResults([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      handleSelect(results[activeIndex]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div className={styles.root}>
      <label className={styles.label}>
        {label}
        {required && <span className={styles.required}> *</span>}
      </label>
      <div className={styles.inputGroup}>
        {value ? (
          <>
            <div
              className={styles.selectedValue}
              role="link"
              onClick={() => onNavigate?.(value)}
              tabIndex={0}
            >
              {value.icon}
              <Text size={300}>{value.name}</Text>
            </div>
            {!disabled && (
              <Tooltip content="Clear" relationship="label">
                <Button
                  icon={<DismissRegular />}
                  appearance="subtle"
                  size="small"
                  onClick={handleClear}
                  aria-label="Clear lookup"
                />
              </Tooltip>
            )}
            {onNavigate && (
              <Tooltip content="Open record" relationship="label">
                <Button
                  icon={<OpenRegular />}
                  appearance="subtle"
                  size="small"
                  onClick={() => onNavigate(value)}
                  aria-label="Open record"
                />
              </Tooltip>
            )}
          </>
        ) : (
          <Popover
            open={open}
            onOpenChange={(_, data) => setOpen(data.open)}
            positioning="below-start"
            trapFocus={false}
          >
            <PopoverTrigger disableButtonEnhancement>
              <Input
                className={styles.input}
                value={query}
                onChange={(_, d) => handleInputChange(d.value)}
                placeholder={placeholder}
                disabled={disabled}
                contentAfter={
                  loading ? (
                    <Spinner size="tiny" />
                  ) : (
                    <SearchRegular />
                  )
                }
                onKeyDown={handleKeyDown}
                role="combobox"
                aria-expanded={open}
                aria-haspopup="listbox"
                aria-autocomplete="list"
              />
            </PopoverTrigger>
            <PopoverSurface className={styles.popoverSurface}>
              <div role="listbox">
                {results.map((item, idx) => (
                  <div
                    key={item.id}
                    role="option"
                    aria-selected={idx === activeIndex}
                    className={mergeClasses(
                      styles.resultItem,
                      idx === activeIndex && styles.resultItemActive,
                    )}
                    onClick={() => handleSelect(item)}
                    onMouseEnter={() => setActiveIndex(idx)}
                  >
                    <span className={styles.resultName}>
                      {item.icon} {item.name}
                    </span>
                    {item.secondaryText && (
                      <span className={styles.resultSecondary}>
                        {item.secondaryText}
                      </span>
                    )}
                    {item.entityType && (
                      <span className={styles.resultSecondary}>
                        {item.entityType}
                      </span>
                    )}
                  </div>
                ))}
                {results.length === 0 && !loading && (
                  <div className={styles.empty}>
                    No records found
                  </div>
                )}
              </div>
              {onAdvancedSearch && (
                <div className={styles.footer}>
                  <span
                    className={styles.footerLink}
                    onClick={onAdvancedSearch}
                    role="button"
                    tabIndex={0}
                  >
                    Advanced Lookup
                  </span>
                </div>
              )}
            </PopoverSurface>
          </Popover>
        )}
        {!value && onAdvancedSearch && (
          <Tooltip content="Advanced lookup" relationship="label">
            <Button
              icon={<ChevronDownRegular />}
              appearance="subtle"
              size="small"
              onClick={onAdvancedSearch}
              disabled={disabled}
              aria-label="Advanced lookup"
            />
          </Tooltip>
        )}
      </div>
    </div>
  );
}
```

---

## LookupModal — Advanced Search Dialog

For complex multi-table lookups with grid results, column sorting, and create-inline:

```tsx
import { useState, useMemo } from "react";
import {
  makeStyles,
  tokens,
  Dialog,
  DialogSurface,
  DialogBody,
  DialogTitle,
  DialogActions,
  Button,
  Input,
  TabList,
  Tab,
  DataGrid,
  DataGridHeader,
  DataGridRow,
  DataGridHeaderCell,
  DataGridBody,
  DataGridCell,
  createTableColumn,
  type TableColumnDefinition,
} from "@fluentui/react-components";
import { SearchRegular, DismissRegular, AddRegular } from "@fluentui/react-icons";

const useStyles = makeStyles({
  surface: { width: "640px", maxHeight: "80vh" },
  search: { marginBottom: tokens.spacingVerticalM },
  grid: { flex: 1, overflow: "auto" },
  footer: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: tokens.spacingHorizontalM,
  },
  resultCount: {
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground3,
  },
});

interface LookupModalColumn {
  key: string;
  label: string;
  /** Render override */
  render?: (item: Record<string, unknown>) => React.ReactNode;
}

interface LookupModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  /** Available entity tabs for multi-table lookup */
  tables?: Array<{ key: string; label: string }>;
  columns: LookupModalColumn[];
  onSearch: (query: string, tableKey?: string) => Promise<Record<string, unknown>[]>;
  onSelect: (item: Record<string, unknown>) => void;
  onCreateNew?: () => void;
}

export function LookupModal(props: LookupModalProps) {
  const {
    open,
    onClose,
    title = "Look Up Record",
    tables,
    columns,
    onSearch,
    onSelect,
    onCreateNew,
  } = props;
  const styles = useStyles();
  const [query, setQuery] = useState("");
  const [activeTable, setActiveTable] = useState(tables?.[0]?.key ?? "");
  const [results, setResults] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const handleSearch = async () => {
    setLoading(true);
    try {
      const data = await onSearch(query, activeTable || undefined);
      setResults(data);
    } finally {
      setLoading(false);
    }
  };

  const gridColumns: TableColumnDefinition<Record<string, unknown>>[] = useMemo(
    () =>
      columns.map((col) =>
        createTableColumn({
          columnId: col.key,
          renderHeaderCell: () => col.label,
          renderCell: (item) =>
            col.render ? col.render(item) : String(item[col.key] ?? ""),
        }),
      ),
    [columns],
  );

  const selectedRow = results.find(
    (r) => (r.id as string) === selectedId,
  );

  return (
    <Dialog open={open} onOpenChange={(_, d) => !d.open && onClose()}>
      <DialogSurface className={styles.surface}>
        <DialogBody>
          <DialogTitle
            action={
              <Button
                appearance="subtle"
                icon={<DismissRegular />}
                onClick={onClose}
                aria-label="Close"
              />
            }
          >
            {title}
          </DialogTitle>

          {tables && tables.length > 1 && (
            <TabList
              selectedValue={activeTable}
              onTabSelect={(_, d) => setActiveTable(d.value as string)}
            >
              {tables.map((t) => (
                <Tab key={t.key} value={t.key}>
                  {t.label}
                </Tab>
              ))}
            </TabList>
          )}

          <Input
            className={styles.search}
            value={query}
            onChange={(_, d) => setQuery(d.value)}
            placeholder="Search..."
            contentAfter={<SearchRegular />}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          />

          <DataGrid
            className={styles.grid}
            items={results}
            columns={gridColumns}
            getRowId={(item) => item.id as string}
            selectionMode="single"
            selectedItems={selectedId ? new Set([selectedId]) : new Set()}
            onSelectionChange={(_, data) => {
              const ids = [...data.selectedItems];
              setSelectedId(ids[0] as string ?? null);
            }}
          >
            <DataGridHeader>
              <DataGridRow>
                {({ renderHeaderCell }) => (
                  <DataGridHeaderCell>{renderHeaderCell()}</DataGridHeaderCell>
                )}
              </DataGridRow>
            </DataGridHeader>
            <DataGridBody<Record<string, unknown>>>
              {({ item, rowId }) => (
                <DataGridRow<Record<string, unknown>> key={rowId}>
                  {({ renderCell }) => (
                    <DataGridCell>{renderCell(item)}</DataGridCell>
                  )}
                </DataGridRow>
              )}
            </DataGridBody>
          </DataGrid>

          <DialogActions className={styles.footer}>
            <span className={styles.resultCount}>
              {results.length} result{results.length !== 1 ? "s" : ""}
            </span>
            <div>
              {onCreateNew && (
                <Button
                  icon={<AddRegular />}
                  appearance="subtle"
                  onClick={onCreateNew}
                >
                  New Record
                </Button>
              )}
              <Button appearance="secondary" onClick={onClose}>
                Cancel
              </Button>
              <Button
                appearance="primary"
                disabled={!selectedRow}
                onClick={() => {
                  if (selectedRow) {
                    onSelect(selectedRow);
                    onClose();
                  }
                }}
              >
                Add
              </Button>
            </div>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}
```

---

## Dataverse `@odata.bind` Pattern

When saving a lookup value back to Dataverse, use `@odata.bind` notation:

```ts
interface LookupBinding {
  entitySetName: string;
  id: string;
}

/**
 * Build the @odata.bind payload for a Dataverse lookup field.
 *
 * @example
 * const payload = {
 *   name: "My Record",
 *   ...buildLookupBind("_parentcustomerid_value", {
 *     entitySetName: "accounts",
 *     id: "abc-123",
 *   }),
 * };
 * // => { name: "My Record", "parentcustomerid_account@odata.bind": "/accounts(abc-123)" }
 */
function buildLookupBind(
  lookupField: string,
  binding: LookupBinding | null,
): Record<string, string | null> {
  // Strip the _value suffix and leading underscore
  const cleanField = lookupField
    .replace(/^_/, "")
    .replace(/_value$/, "");

  const bindKey = `${cleanField}_${binding?.entitySetName?.replace(/s$/, "") ?? ""}@odata.bind`;

  if (!binding) {
    return { [bindKey]: null };
  }

  return {
    [bindKey]: `/${binding.entitySetName}(${binding.id})`,
  };
}
```

---

## Scheduling Conflict Detection Pattern

When a lookup selection triggers related data that could conflict (e.g., booking an appointment
for a date that already has nearby appointments), show inline warnings. This pattern applies
to any "new record" form where the selected values affect availability.

```tsx
// After the user selects a date/time, fetch existing records for that period
const selectedDate = dateTime ? new Date(dateTime) : null;
const { data: dayAppointments } = useAppointments(
  undefined, 1, 200, "requested", "asc",
  !!selectedDate, // enabled — only fetch when a date is selected
);

// Filter to same-day records that could conflict
const sameDayAppts = useMemo(() => {
  if (!selectedDate || !dayAppointments?.items) return [];
  return dayAppointments.items.filter((a) => {
    const d = a.confirmedDateTime ?? a.requestedDateTime;
    return (
      d.getFullYear() === selectedDate.getFullYear() &&
      d.getMonth() === selectedDate.getMonth() &&
      d.getDate() === selectedDate.getDate() &&
      (a.status === "Confirmed" || a.status === "Requested")
    );
  });
}, [dayAppointments, selectedDate]);

// Check for time proximity conflicts
const conflicts = useMemo(() => {
  if (!selectedDate || sameDayAppts.length === 0) return [];
  const requestedTime = selectedDate.getTime();
  return sameDayAppts.filter((a) => {
    const apptTime = (a.confirmedDateTime ?? a.requestedDateTime).getTime();
    const diffMinutes = Math.abs(apptTime - requestedTime) / (1000 * 60);
    return diffMinutes < 60; // Within 1 hour = potential conflict
  });
}, [selectedDate, sameDayAppts]);
```

Display conflicts with a `MessageBar`:

```tsx
{conflicts.length > 0 && (
  <MessageBar intent="warning">
    <MessageBarBody>
      {conflicts.length} existing appointment{conflicts.length > 1 ? "s" : ""} within
      1 hour of this time. Consider a different slot.
    </MessageBarBody>
  </MessageBar>
)}
```

**Rules:**
- **This is a UI hint, not a server-side check.** The backend must enforce true business constraints (see `ioc-development-pattern` skill → server-side delegation).
- Use `useMemo` for derived conflict data — don't filter inside JSX.
- Use `enabled: !!selectedDate` on the query so it only fires after the user picks a date.
- Show conflicts as `MessageBar intent="warning"` — not blocking, just informational.

---

## Usage Example

```tsx
<LookupField
  label="Primary Contact"
  required
  value={
    formData.primaryContact
      ? {
          id: formData.primaryContact.id,
          name: formData.primaryContact.fullname,
          secondaryText: formData.primaryContact.emailaddress1,
        }
      : null
  }
  onSearch={async (query) => {
    const results = await contactService.search(query);
    return results.map((c) => ({
      id: c.contactid,
      name: c.fullname,
      secondaryText: c.emailaddress1,
    }));
  }}
  onChange={(val) => {
    setFormData((prev) => ({
      ...prev,
      primaryContact: val
        ? { id: val.id, fullname: val.name, emailaddress1: val.secondaryText ?? "" }
        : null,
    }));
  }}
  onNavigate={(val) => navigate(`/contacts/${val.id}`)}
  onAdvancedSearch={() => setLookupModalOpen(true)}
/>
```

---

## Rules

- **Debounce all searches** — default 300 ms, never search on every keystroke
- **Keyboard navigation** — support ArrowDown, ArrowUp, Enter, Escape within the results popover
- Use `role="combobox"` on the input and `role="listbox"` / `role="option"` on results for accessibility
- Use Fluent `Popover` for the inline dropdown — not a custom absolute-positioned div
- Use Fluent `Dialog` for the advanced search modal — not a custom overlay
- Use Fluent `DataGrid` in the modal — not a custom `<table>`
- **Clear action** — always provide a clear button when a value is selected
- **Open record** — provide a clickable link/button to navigate to the selected record
- Use `tokens.*` for all colors, spacing, and typography
- **@odata.bind** — always use `@odata.bind` notation when saving lookup values to Dataverse

````
