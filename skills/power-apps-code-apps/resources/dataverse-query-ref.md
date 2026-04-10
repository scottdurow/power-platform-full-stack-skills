# Dataverse Query & Entity Reference (Supplementary)

Supplementary reference for Dataverse data structures, OData query syntax, common
entity columns, and formatting patterns used when building Code App services.

> **Reminder:** Code Apps use generated service classes (e.g. `AccountsService.getAll()`),
> not `context.webAPI` or `Xrm.WebApi`. See `resources/dataverse-crud-patterns.md` for
> full CRUD examples using the correct API surface.

---

## OData Query Options

### $select — Column Projection

```text
select: ["fullname", "emailaddress1", "telephone1"]
```

Only fetches specified columns. Reduces payload size.

### $filter — Filtering

```text
filter: "statecode eq 0 and contains(fullname, 'Smith')"
```

**Comparison operators:**

- `eq` (equals), `ne` (not equals)
- `gt` (greater than), `ge` (greater or equal)
- `lt` (less than), `le` (less or equal)

**Logical operators:**

- `and`, `or`, `not`

**String functions:**

- `contains(field, 'value')`
- `startswith(field, 'value')`
- `endswith(field, 'value')`

**Date functions:**

- `year(field)`, `month(field)`, `day(field)`

**Null checks:**

- `field eq null`, `field ne null`

### $orderby — Sorting

```text
orderBy: "fullname asc"
orderBy: "createdon desc, fullname asc"
```

### $top and $skip — Pagination

```text
top: 50        // Return max 50 records
skip: 100      // Skip first 100 records
```

### $expand — Related Records

```text
// Note: Check if supported in Code Apps generated services
// expand may be handled differently than in raw OData
```

---

## Common Dataverse Entity Patterns

### Standard Columns (most entities have these)

- `statecode` — Record state (0=Active, 1=Inactive)
- `statuscode` — Status reason (varies by entity)
- `createdon` — DateTime of creation
- `modifiedon` — DateTime of last modification
- `createdby` — Lookup to creating user
- `modifiedby` — Lookup to modifying user
- `ownerid` — Lookup to owner (user or team)

### Contact Entity

- `fullname`, `firstname`, `lastname`
- `emailaddress1`, `emailaddress2`, `emailaddress3`
- `telephone1`, `telephone2`, `mobilephone`
- `address1_line1`, `address1_city`, `address1_stateorprovince`, `address1_postalcode`
- `jobtitle`, `department`
- `parentcustomerid` — Lookup to Account

### Account Entity

- `name` — Account name
- `emailaddress1`, `telephone1`, `websiteurl`
- `address1_line1`, `address1_city`, `address1_stateorprovince`
- `revenue`, `numberofemployees`
- `industrycode`, `accountcategorycode`
- `primarycontactid` — Lookup to Contact

---

## Formatting Reference

Common formatting needs in Code Apps (use the JavaScript `Intl` API):

```typescript
// Currency
new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(1234.56)
// "US$1,234.56"

// Date
new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(new Date())
// "Feb 8, 2026"

// Number
new Intl.NumberFormat('en-US').format(1234567)
// "1,234,567"
```
