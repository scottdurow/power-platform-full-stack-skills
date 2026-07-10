# Generative Pages Code Generation Rules Reference

Comprehensive rules for generating generative page code. Read this file during code generation (Phase 6).

---

## Critical Rules

1. **React 17 + TypeScript**: All code must use React 17 with TypeScript
2. **Fluent UI v9**: Use `@fluentui/react-components` (DatePicker from `@fluentui/react-datepicker-compat`, TimePicker from `@fluentui/react-timepicker-compat` — both require `mountNode` prop)
3. **Single File**: All code (components, utilities) in one file; each as separate top-level function (no nesting)
4. **Limited Imports**: Only React, Fluent UI v9, FluentUI icons, and D3.js for charts
5. **DataAPI**: ONLY use when explicit TableRegistrations provided; otherwise use mocked data
6. **Entity Logical Names**: Use singular lowercase (e.g., `"account"` not `"accounts"`)
7. **Styling**: Use `makeStyles` with tokens; avoid inline styles except for dynamic values
8. **Responsive Design**: Use flexbox and relative units; NEVER use `100vh`/`100vw`
9. **Icons**: Import from `@fluentui/react-icons`; use unsized variants only (e.g., `AddRegular` not `Add24Regular`). Not every icon in the package resolves in the genpage runtime — see **Common Errors §5**.
10. **No External Libraries**: No routing libraries (React Router) or assumptions of implicit dependencies
11. **No FluentProvider**: Already provided at root. Adding a second `FluentProvider` (even for a theme override) causes a **double-render flicker** in React 17 — the tree paints once unstyled, then re-paints. For dark mode / theme overrides use the two-div `themeToVars` pattern (see **Preventing Double-Render Flicker**).
12. **Forbidden Functions**: Don't use `createTheme`, `mergeThemes`, `useTheme` (don't exist in Fluent UI v9)
13. **Batched async state**: React 17 does NOT batch `setState` calls made inside async callbacks — use one state object and a single `setData({...})` call (see **Preventing Double-Render Flicker**).
14. **Derive `pageInput` synchronously**: read `pageInput` from props (not `useState`), early-return when a required field is missing, initialize `loading: true` on frame 0, and never gate rendering behind `setTimeout`/`ready` flags (see **Preventing Double-Render Flicker**).

---

## Supported Libraries

Only these libraries are available. Do NOT use any other library.

```
"react": "^17.0.2"
"uuid": "^9.0.1"
"@fluentui/react-icons": "^2.0.292"
"@fluentui/react-calendar-compat": "^0.2.2"
"@fluentui/react-components": "^9.46.4"
"@fluentui/react-datepicker-compat": "^0.5.0"
"@fluentui/react-timepicker-compat": "^0.3.0"
"@fluentui/react-theme": "^9.1.24"
"d3": "^7.9.0"
```

**CRITICAL**: DatePicker must be imported from `@fluentui/react-datepicker-compat` and TimePicker from `@fluentui/react-timepicker-compat` (NOT from `@fluentui/react-components`)

---

## Component Structure

Standard component pattern:

```typescript
import {useEffect, useState} from 'react';
import type {
  TableRow,
  DataColumnValue,
  RowKeyDataColumnValue,
  QueryTableOptions,
  ReadableTableRow,
  ExtractFields,
  GeneratedComponentProps
} from "./RuntimeTypes";

// Additional imports: @fluentui/react-components, @fluentui/react-icons, @fluentui/react-datepicker-compat, d3

// Utility functions as separate top-level functions

// Sub-components as separate top-level functions

const GeneratedComponent = (props: GeneratedComponentProps) => {
  const { dataApi, pageInput } = props;
  // Component implementation
}

export default GeneratedComponent;
```

---

## Layout and Styling

### Design Principles

- Follow Microsoft Fluent Design System principles
- Use sentence case for all text
- Use theme tokens (e.g., `tokens.spacingVerticalXL`, `tokens.colorNeutralBackground1`)
- `makeStyles` for styling; inline styles only for dynamic values
- Group content in sections for visual separation

### Responsive Design

- Mobile-first; adapt to 320px, 480px, 768px, 1024px, 1440px breakpoints
- Use relative units (%, rem, em); avoid fixed widths
- Root container is flex column; use flex properties to fill space
- `boxSizing: border-box`; images: `max-width: 100%, height: auto`
- NEVER use `100vh`/`100vw`

### Page Layout

- Page-level functions (nav, search, filters) in header opposite title
- Only scrollable bodies scroll, not entire page
- Fix height of parent, set overflow on content area
- Consistent padding/spacing; strong text contrast
- Include hover/focus/active states

### Scrollable Areas

- Use fixed `maxHeight` for parent + `overflow: auto` for scrollable area
- Calculate `maxHeight: calc(100% - [fixed element heights])`
- Only content area scrolls, never entire page
- Example:

```typescript
<div style={{ maxHeight: 'calc(100% - 100px)', overflow: 'auto' }}>
  <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
    {/* scrollable content */}
  </div>
</div>
```

### Navigation

- Multiple screens: Use Fluent UI v9 Tabs/Breadcrumbs
- Provide back/forward navigation for wizard flows
- No React Router or hash/history API routing

### User-Provided Mockups/Screenshots

- When user provides mockups, those take precedence for layout, structure, and visual design
- Follow the provided design closely while adapting to Fluent UI v9 components
- Maintain all technical constraints: accessibility, responsive design, semantic HTML
- If the mockup conflicts with accessibility, prioritize accessibility while staying close to the visual design

---

## Accessibility

- Use semantic HTML elements (`button`, `nav`, `main`, `section`, etc.)
- Add `aria-label` to icon-only buttons and interactive elements
- Use `aria-labelledby`/`aria-describedby` for form sections
- Ensure text contrast meets WCAG AA standards (use theme tokens)
- Include keyboard navigation support (tab order, enter/space for actions)
- Example:

```typescript
<Button aria-label="Delete item" icon={<DeleteRegular />} />
<section aria-labelledby="form-title" aria-describedby="form-desc">
  <Text id="form-title">Account Form</Text>
</section>
```

---

## Localization

### When to Apply

Only apply localization when `pac model list-languages` (run in Phase 2) returns **multiple languages** or **any non-English language**. English-only environments skip this entire section.

### Language Detection

Detect the user's UI language at component mount using the Xrm global context:

```typescript
const language = React.useMemo(() => {
  const uiLanguageId = (typeof Xrm !== "undefined" &&
    Xrm.Utility?.getGlobalContext()?.userSettings?.languageId) || 1033;
  const langMap: Record<number, { code: string; name: string; isRtl: boolean }> = {
    // Populate from pac model list-languages output
    // Example: 1033: { code: "en-US", name: "English", isRtl: false },
  };
  return langMap[uiLanguageId] || { code: "en-US", name: "English", isRtl: false };
}, []);
```

### Translation Dictionary

Create a translations dictionary with entries for every detected language. All user-visible text must come from this dictionary — **NEVER hardcode display text in JSX**.

**IMPORTANT:** Do NOT put date formats, currency symbols, or number formats in the translations dictionary. These MUST come from the user's Dataverse `usersettings` via `dataApi` (see User Settings for Formatting below).

```typescript
const translations: Record<string, Record<string, string>> = {
  "en-US": {
    title: "Dashboard",
    save: "Save",
    cancel: "Cancel",
  },
  "ar-SA": {
    title: "لوحة القيادة",
    save: "حفظ",
    cancel: "إلغاء",
  },
};

const translate = (key: string): string =>
  translations[language.code]?.[key] || translations["en-US"]?.[key] || key;
```

Usage: `<Text>{translate("title")}</Text>` — never `<Text>Dashboard</Text>`.

### RTL Layout Support

Detect RTL from the language LCID. Arabic (1025, 2049, 3073, 4097, 5121) and Hebrew (1037) are RTL.

- Wrap root element with `dir` attribute: `<div dir={language.isRtl ? "rtl" : "ltr"}>`.
- Use **logical CSS properties** instead of physical ones:
  - `marginInlineStart` / `marginInlineEnd` (not `marginLeft` / `marginRight`)
  - `paddingInlineStart` / `paddingInlineEnd` (not `paddingLeft` / `paddingRight`)
  - `insetInlineStart` / `insetInlineEnd` (not `left` / `right`)
  - `textAlign: "start"` / `textAlign: "end"` (not `"left"` / `"right"`)

### User Settings for Formatting

**MANDATORY:** Fetch user formatting preferences from `usersettings` via `dataApi`. Required even for mock data pages — `usersettings` is always available.

Retrieve: `uilanguageid`, `localeid`, `decimalsymbol`, `numberseparator`, `currencysymbol`, `dateformatstring`, `dateseparator`.

```typescript
const [userSettings, setUserSettings] = React.useState<any>(null);

React.useEffect(() => {
  const fetchUserSettings = async () => {
    try {
      const currentUserId = (typeof Xrm !== "undefined" &&
        Xrm.Utility?.getGlobalContext()?.userSettings?.userId)
        ?.replace("{", "").replace("}", "");
      if (!currentUserId) return;
      const settings = await dataApi.retrieveRow("usersettings" as any, {
        id: currentUserId,
        select: ["uilanguageid", "localeid", "decimalsymbol", "numberseparator",
                 "currencysymbol", "dateformatstring", "dateseparator"] as any,
      });
      setUserSettings(settings);
    } catch (error) {
      console.error("Failed to fetch user settings", error);
    }
  };
  void fetchUserSettings();
}, [dataApi]);
```

**Formatting helpers — NEVER hardcode date formats or currency symbols:**

```typescript
const formatDate = (date: Date | string | null): string => {
  if (!date) return "";
  const d = typeof date === "string" ? new Date(date) : date;
  if (!userSettings) return d.toLocaleDateString();
  const fmt = userSettings.dateformatstring;
  const sep = userSettings.dateseparator;
  if (!fmt || !sep) return d.toLocaleDateString();
  const year = d.getFullYear();
  const month = d.getMonth() + 1;
  const day = d.getDate();
  return fmt
    .replace(/[/\-.]/g, sep)
    .replace(/yyyy|yy|MM|M|dd|d/g, (token: string) => {
      switch (token) {
        case "yyyy": return String(year);
        case "yy": return String(year).slice(-2);
        case "MM": return String(month).padStart(2, "0");
        case "M": return String(month);
        case "dd": return String(day).padStart(2, "0");
        case "d": return String(day);
        default: return token;
      }
    });
};

const formatNumber = (num: number): string => {
  if (!userSettings?.decimalsymbol || !userSettings?.numberseparator) {
    return num.toLocaleString();
  }
  const [intPart, decPart] = num.toString().split(".");
  const formatted = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, userSettings.numberseparator);
  return decPart ? `${formatted}${userSettings.decimalsymbol}${decPart}` : formatted;
};

const formatCurrency = (amount: number): string => {
  if (!userSettings?.currencysymbol) return formatNumber(amount);
  return `${userSettings.currencysymbol}${formatNumber(amount)}`;
};
```

---

## Special Patterns

### Charts and Visualization

- Use D3.js for all charts
- D3 uses `group()` not `nest()`
- Include tooltips, hover states, click behaviors
- Smooth transitions (300-500ms)

### Image Generation

- Cannot generate images or media files
- Create visuals using SVG and CSS instead
- Add styling/animations to make SVG/CSS graphics visually appealing
- NEVER use external image URLs unless user explicitly requests it

### File Upload (Fluent UI v9 has no file uploader component)

```typescript
const fileInputRef = useRef<HTMLInputElement>(null);
const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);

const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
  if (event.target.files) {
    setUploadedFiles(prev => [...prev, ...Array.from(event.target.files)]);
  }
};

return (
  <>
    <input
      type="file"
      multiple
      ref={fileInputRef}
      onChange={handleFileUpload}
      style={{ display: "none" }}
    />
    <Button onClick={() => fileInputRef.current?.click()}>Upload Files</Button>
  </>
);
```

---

## Preventing Double-Render Flicker

Generative pages run on **React 17** inside the model-driven host, which re-evaluates the page module on every navigation. The five patterns below prevent the visible double-render — the flash-of-blank-then-content, or a flash of the empty state before data arrives — that is the most common genpage polish bug ("dual rendering"). Apply every pattern that is relevant to the page.

### 1. Never nest a `FluentProvider`

The host already wraps the page in a `FluentProvider`. Adding a second one — even to override the theme — mounts the Fluent styling context twice, so the whole tree paints once unstyled and then re-paints styled: a visible flicker on every load. For a theme override, use the two-div `themeToVars` pattern below instead of a nested provider.

### 2. Dark mode / theme override — two-div `themeToVars` pattern

Do NOT wrap the page in `<FluentProvider theme={webDarkTheme}>`. Apply the theme tokens synchronously as CSS custom properties on an **outer** div, and read them via `makeStyles` on an **inner** div. Putting both `style={themeToVars(...)}` and `className={styles.root}` on the *same* div causes a CSS-variable self-reference flicker, because `makeStyles` reads the very variables `themeToVars` is writing.

Implement `themeToVars` locally (it is not exported by `@fluentui/react-components`):

```typescript
import { webDarkTheme, webLightTheme } from "@fluentui/react-components";

function themeToVars(theme: Record<string, string>): React.CSSProperties {
  const vars: Record<string, string> = {};
  Object.entries(theme).forEach(([k, v]) => { vars[`--${k}`] = v; });
  return vars as React.CSSProperties;
}

// Outer div sets the CSS vars AND owns the scroll box; inner div reads them via className.
// The outer div MUST set height: "100%" and overflow: "hidden" so the inner div can scroll.
<div style={{ ...themeToVars(isDark ? webDarkTheme : webLightTheme), height: "100%", overflow: "hidden" }}>
  <div className={styles.root}>
    {/* all Fluent descendants inherit the theme through the CSS variables */}
  </div>
</div>
```

### 3. Batched async state — one `setData`, not many `setState`

React 17 does **not** batch `setState` calls made inside `async`/`await` callbacks or promise handlers — each one triggers its own render. A fetch that calls `setRecords(...)` then `setLoading(false)` produces extra renders and often a flash of the empty state. Use a **single state object** and a **single** `setData({...})` call at the end of the effect:

```typescript
// WRONG — multiple renders, empty-state flash
const [records, setRecords] = useState<Row[]>([]);
const [loading, setLoading] = useState(true);
useEffect(() => {
  (async () => {
    const t = await dataApi.queryTable("account", { select: ["name"] });
    setRecords(t.rows);   // render
    setLoading(false);    // render
  })();
}, [dataApi]);

// CORRECT — single batched render
const [data, setData] = useState<{ records: Row[]; loading: boolean; error: string | null }>(
  { records: [], loading: true, error: null }
);
useEffect(() => {
  (async () => {
    try {
      const t = await dataApi.queryTable("account", { select: ["name"] });
      setData({ records: t.rows, loading: false, error: null });   // one render
    } catch (e) {
      setData({ records: [], loading: false, error: String(e) });
    }
  })();
}, [dataApi]);
```

For multi-entity loads use `Promise.all` / `Promise.allSettled` so a single `setData` completes the whole load. Never put the data setters in `try` and `setLoading(false)` in `finally` — that always adds an intermediate render. Do NOT wrap the fetch in `useCallback` keyed on `dataApi`; `dataApi` gets a new reference each render and would re-fire the effect.

### 4. Derive `pageInput` synchronously (no blank-flip-to-spinner)

When a page opens with record context, `pageInput` is available on the **first** render. Read it directly from props — do not copy it into `useState` (state init schedules a re-render), and do not gate rendering behind a `setTimeout` or a `pageInputReady` flag (a delay lets the host fall back to the previous page). Initialize `loading: true` when a `recordId` is present so the spinner shows on frame 0 instead of a blank page that flips to a spinner:

```typescript
const { dataApi, pageInput } = props;
const recordId = pageInput?.recordId;
const entityName = pageInput?.entityName;

// Early-return when required input is missing — no conditional wrapper div.
if (entityName !== "account" || !recordId) {
  return <div className={styles.root}><Text>No account selected.</Text></div>;
}

const [data, setData] = useState<{ row: ReadableAccount | null; loading: boolean; error: string | null }>(
  () => ({ row: null, loading: true, error: null })   // spinner on frame 0
);
useEffect(() => {
  (async () => {
    try {
      const row = await dataApi.retrieveRow("account", { id: recordId, select: ["name", "statuscode"] });
      setData({ row, loading: false, error: null });
    } catch (e) {
      setData({ row: null, loading: false, error: String(e) });
    }
  })();
}, [dataApi, recordId]);
```

### 5. Cache across navigations on `window`

The host **re-evaluates the page module on every navigation**, so module-level variables (`let cache = null`) reset each visit — the page re-fetches and re-shows the spinner even when returning to a page just viewed. Persist fetched data on `window` (which survives module re-evaluation for the tab's lifetime) and pre-warm the initial state from it so return visits render instantly with no spinner:

```typescript
const CACHE_KEY = "__ppAccountListCache";
const [data, setData] = useState<{ records: Row[]; loading: boolean; error: string | null }>(() => {
  const cached = (window as any)[CACHE_KEY] as Row[] | undefined;
  return { records: cached ?? [], loading: !cached, error: null };
});
useEffect(() => {
  if ((window as any)[CACHE_KEY]) return;   // cache hit — nothing to fetch
  (async () => {
    try {
      const t = await dataApi.queryTable("account", { select: ["name"], pageSize: 200 });
      (window as any)[CACHE_KEY] = t.rows;
      setData({ records: t.rows, loading: false, error: null });
    } catch (e) {
      setData({ records: [], loading: false, error: String(e) });
    }
  })();
}, [dataApi]);
```

Use a unique `window.__pp<Entity>Cache` key per entity to avoid collisions. For detail pages, use a `Map<recordId, Row>` on `window` keyed by record id.

---

## DataAPI Rules

**CRITICAL — MUST FOLLOW ALL:**

1. **Only use dataApi when TableRegistrations provided** — NEVER assume tables/entities/fields exist
2. **NEVER guess column names** — Always verify from RuntimeTypes.ts. Custom entities have unpredictable column names.
3. **Entity logical names** — Singular lowercase (e.g., `"account"`)
4. **Only defined fields** — Reference only columns that exist in the generated schema
5. **Mocked data fallback** — If no types provided, use sample data
6. **No placeholder CRUD** — Don't include CRUD calls without proper types
7. **No dynamic column generation** — Don't generate DataGrid columns from assumed schemas
8. **Preserve API signatures** — Don't rename dataApi methods/parameters
9. **Check TableRegistrations** — Only use tables defined in TableRegistrations interface
10. **Follow dataApi_definition** — Use the DataAPI interfaces defined below
11. **Lookup FK fields use path format, NOT `@odata.bind`** — When writing a lookup/FK field in `createRow` or `updateRow`, use the `_xxx_value` field name from RuntimeTypes.ts with the path string value (e.g. `` `/esd_event(${id})` ``). The standard OData `"entityid@odata.bind"` convention is **not** supported by the genpage DataAPI.
12. **TimeZoneIndependent / Date-only columns: read with LOCAL accessors, write WITHOUT a `Z`** — Applies whenever a column is **Date-only** or **TimeZoneIndependent** (typical for “reported on”, “due date”, milestone fields). Never round-trip these through UTC. **Reading:** do NOT use `.toISOString()` to pull out the date parts — in any negative-UTC-offset timezone it shifts the day back by one (a `2026-06-15` value renders as `2026-06-14`). Use local accessors (`getFullYear()` / `getMonth()` / `getDate()`), or the `usersettings`-based `formatDate` helper. **Writing:** pass a plain string with **no `Z`** suffix — `YYYY-MM-DD` for Date-only, `YYYY-MM-DDTHH:mm:ss` for datetime. A trailing `Z` makes Dataverse read the local wall-clock time as UTC and shifts the stored value.

### DataGrid Requirements

- Import `createTableColumn` from Fluent UI v9
- Define all columns using `createTableColumn`
- Enable column sorting by default (`sortable: true`)
- Enable column filtering when appropriate
- Use mocked data if no data source provided

---

## DataAPI Type Definitions

```typescript
// Core Types
export type DataColumnValue = string | number | boolean | Date | null;
export type RowKeyDataColumnValue = string;

export interface DataRow {
  [column: string]: DataColumnValue
}

export type TableRow<R extends DataRow = DataRow> = R;

export interface DataTable<T> {
  rows: T[];
  hasMoreRows: boolean;
  loadMoreRows?: () => Promise<DataTable<T>>;
}

export type ExtractFields<T, FieldType = DataColumnValue> = {
  [K in keyof T as Required<T>[K] extends FieldType ? K : never]: T[K]
};

export type ExtractSelectable<E> = {
  [K in keyof ExtractFields<E, DataColumnValue>]: E[K]
};

export type ReadableTableRow<E> = ExtractSelectable<E> & {
  [K in keyof ExtractFields<E, DataColumnValue> as `${Extract<K, string>}@OData.Community.Display.V1.FormattedValue`]?: string
};

export type ExcludeReadonly<T> = {
  [P in keyof T as (<Q>() => Q extends { [K in P]: T[P] } ? 1 : 2) extends
    (<Q>() => Q extends { -readonly [K in P]: T[P] } ? 1 : 2) ? P : never]: T[P]
};

export type WritableTableRow<E extends TableRow> = {
  [K in keyof ExcludeReadonly<ExtractFields<E, DataColumnValue>>]: E[K]
}

// Query Options
export interface QueryTableOptions<E extends TableRow> {
  select?: (keyof ExtractSelectable<E>)[];
  pageSize?: number;
  filter?: string;  // ODATA $filter
  orderBy?: string; // ODATA $orderby
}

export interface RetrieveRowOptions<E extends TableRow> {
  id: string;
  select?: (keyof ExtractSelectable<E>)[];
}

// Registrations
export interface BaseTableRegistrations {
  [tableName: string]: TableRow;
}

export interface BaseEnumRegistrations {
  [enumName: string]: number;
}

export interface EnumChoice<E extends EnumName<ER>, ER extends BaseEnumRegistrations> {
  label: string;
  value: ER[E];
}

// Main API Interface
export interface BaseUxAgentDataApi<TR extends BaseTableRegistrations, ER extends BaseEnumRegistrations> {
  createRow<T extends keyof TR>(tableName: T, row: WritableTableRow<TR[T]>): Promise<RowKeyDataColumnValue>;
  updateRow<T extends keyof TR>(tableName: T, rowId: RowKeyDataColumnValue, row: WritableTableRow<TR[T]>): Promise<void>;
  deleteRow<T extends keyof TR>(tableName: T, rowId: RowKeyDataColumnValue): Promise<void>;
  retrieveRow<T extends keyof TR>(tableName: T, options: RetrieveRowOptions<TR[T]>): Promise<ReadableTableRow<TR[T]>>;
  queryTable<T extends keyof TR>(tableName: T, query: QueryTableOptions<TR[T]>): Promise<DataTable<ReadableTableRow<TR[T]>>>;
  getChoices<E extends EnumName<ER>>(enumName: E): Promise<EnumChoice<E, ER>[]>;
}
```

---

## Calling a Custom API / action (no SDK — raw Web API)

`dataApi` covers table CRUD + `queryTable` + `getChoices` only — there is **no** `execute` / action
method, and generative pages don't get the client SDK (`Xrm.WebApi`). To invoke a Custom
API / action / function, call the Dataverse **Web API directly** with a same-origin `fetch` (the page
already runs authenticated inside the model-driven host):

```ts
const res = await fetch("/api/data/v9.2/your_CustomApiName", {
  method: "POST",
  headers: { "Content-Type": "application/json", "OData-MaxVersion": "4.0", "OData-Version": "4.0" },
  body: JSON.stringify({ InputParameterName: "value" }),
});
const data = res.ok ? await res.json() : null;
```

This is an escape hatch beyond the sanctioned `dataApi` surface. Prefer `dataApi` for CRUD; when the
server logic can be triggered by a write, register a **table-message plugin** (fires on
`createRow` / `updateRow`) instead of an explicit action call.

---

## DataAPI Usage Examples

```typescript
// User-provided type definitions example:
const enum Table1Status { Active = 0, Dormant = 1 }

type Table1 = TableRow<{
  readonly id: RowKeyDataColumnValue;
  name: string;
  phoneNumber?: string;
  status?: Table1Status;
}>

interface TableRegistrations extends BaseTableRegistrations {
  "table1": Table1;
}

interface EnumRegistrations extends BaseEnumRegistrations {
  "table1-status": Table1Status;
}

declare const dataApi: BaseUxAgentDataApi<TableRegistrations, EnumRegistrations>;

// Query with pagination
const result = await dataApi.queryTable("table1", {
  select: ["name", "status"],
  filter: `contains(name,'test')`,
  orderBy: `name asc`,
  pageSize: 50
});

// Load more pages
if (result.hasMoreRows && result.loadMoreRows) {
  const nextPage = await result.loadMoreRows();
}

// Create
await dataApi.createRow("table1", {
  name: "New Record",
  status: Table1Status.Active
});

// Update
await dataApi.updateRow("table1", "record-id", { name: "Updated" });

// Retrieve
const row = await dataApi.retrieveRow("table1", {
  id: "record-id",
  select: ["name", "status"]
});

// Formatted values
const formattedStatus = row["status@OData.Community.Display.V1.FormattedValue"];

// Lookup fields: GUID vs display name
const contactGuid = row._primarycontactid_value;
const contactName = row["_primarycontactid_value@OData.Community.Display.V1.FormattedValue"];

// Enum choices
const choices = await dataApi.getChoices("table1-status");
```

---

## Common Errors

### 1. Undefined Identifier

Every identifier must be defined or imported. Don't assume implicit availability.

```typescript
// BAD: processData not defined
const result = processData(data);

// FIX: Define the function
function processData(data) { return data.map(x => x * 2); }
```

### 2. Missing Error Handling

Always wrap async dataApi calls in try-catch.

```typescript
// BAD: Unhandled promise rejection
const data = await dataApi.queryTable("table1", {});

// FIX: Wrap in try-catch
try {
  const data = await dataApi.queryTable("table1", {});
  setRecords(data.rows);
} catch (error) {
  console.error("Failed to load data:", error);
  setErrorMessage("Unable to load data. Please try again.");
}
```

**Do NOT annotate the catch binding.** `catch (error: any)` — or any `catch (error: SomeType)` — makes the genpage transpiler fail with `Illegal return statement`. Always use a bare `catch (error)`.

### 3. Inline Styles Instead of makeStyles

```typescript
// BAD: inline styles for static styling
<div style={{ padding: "20px", gap: "16px", display: "flex" }}>

// FIX: Use makeStyles with tokens
const useStyles = makeStyles({
  container: {
    display: "flex",
    gap: tokens.spacingVerticalL,
    padding: tokens.spacingHorizontalXL
  }
});
```

### 4. Wrong DatePicker / TimePicker Import

```typescript
// BAD: importing from react-components
import { DatePicker } from "@fluentui/react-components";

// FIX: import from compat packages
import { DatePicker } from "@fluentui/react-datepicker-compat";
import { TimePicker } from "@fluentui/react-timepicker-compat";
```

### 5. Sized or Unavailable Icon Variants

```typescript
// BAD: sized variant
import { Add24Regular } from "@fluentui/react-icons";

// FIX: unsized variant
import { AddRegular } from "@fluentui/react-icons";
```

**Also: not every icon exports at runtime in the genpage bundle.** Some names (e.g. `ClipboardTaskListRegular`) are missing and render nothing or break the page. Stick to common, verified icons — `AddRegular`, `EditRegular`, `DeleteRegular`, `SearchRegular`, `FilterRegular`, `ArrowSortRegular`, `CheckmarkCircleRegular`, `DismissRegular`, `WarningRegular`, `InfoRegular`, `CalendarRegular`, `PersonRegular`, `BuildingRegular`, `MoneyRegular`, `LocationRegular`, `OpenRegular`, `NoteRegular`, `WrenchRegular`, `ChevronDownRegular`, `ChevronUpRegular`, `ArrowTrendingRegular` — and if you need an unusual one, confirm it renders before relying on it.

### 6. Hardcoded Currency/Date Formats

```typescript
// BAD: hardcoded formats
<span>${amount}</span>
new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" })

// FIX: use usersettings-based helpers
<span>{formatCurrency(amount)}</span>
```

### 7. Wrong Lookup Binding Format in createRow / updateRow

The genpage DataAPI does **not** support the standard OData `@odata.bind` property syntax for setting lookup fields. Always use the `_xxx_value` field name (as declared in RuntimeTypes.ts) with the entity path string.

The type hint is in RuntimeTypes.ts itself — FK fields are typed as `` `/esd_event(${string})` ``, telling you the exact value format expected.

```typescript
// BAD: @odata.bind is unsupported — the record is created but all lookups are blank
await dataApi.createRow("esd_scheduleslot", {
  esd_name: "My Session",
  "esd_eventid@odata.bind": `/esd_events(${eventId})`,   // ❌
  "esd_roomid@odata.bind":  `/esd_rooms(${roomId})`,      // ❌
} as any);

// GOOD: use the _xxx_value field with /entity(guid) path format
await dataApi.createRow("esd_scheduleslot", {
  esd_name: "My Session",
  _esd_eventid_value:  `/esd_event(${eventId})`,   // ✅ singular entity name, _value suffix
  _esd_roomid_value:   `/esd_room(${roomId})`,      // ✅
} as any);
```

**Rules:**

- Field name: `_<navigationproperty>_value` (matches RuntimeTypes.ts FK field)
- Value format: `` `/esd_entityname(${guid})` `` — singular, lowercase entity logical name, no trailing `s`
- Cast the row to `as any` since WritableTableRow excludes the FK field (it is typed as a template literal, not a plain string)
- Never use plural entity names in the path (e.g. `/esd_events(...)` is wrong, `/esd_event(...)` is correct)
