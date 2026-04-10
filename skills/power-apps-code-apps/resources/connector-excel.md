# Excel Online (Business) Connector — Code Apps

Guide for connecting Power Apps Code Apps to Excel Online via the `excelonlinebusiness` connector.

> **API ID:** `excelonlinebusiness`
> **Connector type:** Tabular (requires `-c`, `-d`, and `-t`)

---

## Add Connector

Ask the user:

1. Where is the workbook? (OneDrive or SharePoint)
2. Workbook file name
3. Which table(s) in the workbook to access

```bash
# OneDrive workbook
pac code add-data-source -a excelonlinebusiness -c <connection-id> -d 'me' -t 'Table1'

# SharePoint workbook — dataset is the document library path
pac code add-data-source -a excelonlinebusiness -c <connection-id> -d 'sites/your-site' -t 'Table1'
```

Run for each table the user needs.

---

## Flat Body Pattern (Critical)

The `body` for Excel operations is a **flat key-value object** matching column headers. Do **NOT** wrap in `{ items: ... }`:

```typescript
// ✅ CORRECT — flat object
body: { column1: "value1", column2: "value2" }

// ❌ WRONG — no items wrapper
body: { items: [{ column1: "value1" }] }
```

---

## OneDrive vs SharePoint Sources

| Source | `source` Parameter | `drive` Parameter |
|--------|-------------------|-------------------|
| OneDrive (personal) | `"me"` | `"me"` |
| SharePoint | `"sites/your-site"` | `"drive-id"` |

---

## Code Examples

### Add a Row (OneDrive)

```typescript
await ExcelOnlineBusinessService.AddRowIntoTable({
  source: "me",
  drive: "me",
  file: "MyWorkbook.xlsx",
  table: "Table1",
  body: { column1: "value1", column2: "value2" } // Flat object, NO "items" wrapper
});
```

### Add a Row (SharePoint)

```typescript
await ExcelOnlineBusinessService.AddRowIntoTable({
  source: "sites/your-site",
  drive: "drive-id",
  file: "SharedWorkbook.xlsx",
  table: "Table1",
  body: { column1: "value1", column2: "value2" }
});
```

---

## Navigating the Generated Service

```bash
grep -n "async \w\+" src/generated/services/ExcelOnlineBusinessService.ts
```
