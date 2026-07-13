# Data Modeler — Schema Output Format

Use this exact structure when producing Dataverse schema designs.

## Publisher

```
Prefix: cnt
Option Value Prefix: 10000
```

## Solution

```
Unique Name: ContosoHRModule
Version: 1.0.0.0
```

## Tables

For each table:

```
TABLE: cnt_Project
  Display Name: Project / Projects
  Ownership: UserOwned
  HasNotes: true
  HasActivities: true
  Primary Name: cnt_ProjectName (max 200)

  COLUMNS:
    cnt_Description    | Memo           | Optional   | MaxLength 5000
    cnt_StartDate      | DateTime       | Required   | DateAndTime, UserLocal
    cnt_Budget         | Money          | Optional   | PrecisionSource 2
    cnt_Priority       | Picklist       | Required   | Local: Low/Medium/High/Critical
    cnt_Status         | Picklist       | Required   | Global: cnt_projectstatus
    cnt_IsActive       | Boolean        | Optional   | Default true, Yes/No

  RELATIONSHIPS:
    cnt_account_project | 1:N from Account | Lookup: cnt_AccountId (Required)
      Cascade: Delete=RemoveLink, Assign=Cascade, Share=Cascade
```

## Global Option Sets

```
cnt_projectstatus: Not Started (100000000), In Progress (100000001), Completed (100000002), On Hold (100000003)
```

## Common Pitfalls

- Don't forget the Primary Name attribute on every table
- Don't use `OrganizationOwned` for transactional data (it can't be assigned/shared)
- Don't create local option sets for values that might be reused — use global
- Don't set `Delete=Cascade` on relationships unless you genuinely want child record deletion
- Don't forget to specify the publisher prefix on every SchemaName
- Don't store documents or pictures as base64 in a text/`Memo` column — use a `File`
  column for documents and an `Image` column for pictures, and plan the upload/download
  surface (Power Pages `/_api` file endpoint, code-app chunked block API)
- Consider whether DateTime fields should be UserLocal, DateOnly, or TimeZoneIndependent

## Permanent Design Decisions Checklist

Before finalizing the schema, verify these IRREVERSIBLE decisions:

1. **Column data types** — Cannot change after saving (exception: text to autonumber). Double-check every column type.
2. **Table logical names** — Permanent. Display name can change, but `SchemaName` cannot. Use clear, descriptive names.
3. **Ownership type** — Cannot change between "Organization" and "User or Team" after creation. Choose based on security requirements:
   - `UserOwned` when records need per-user/per-team security (most common)
   - `OrganizationOwned` when all users should see all records (reference/config data)
4. **File attachments** — Must be enabled at table creation time. Cannot enable later. Enable `HasNotes` and `HasActivities` if needed.
5. **Alternate key columns** — Cannot apply column-level security to columns in alternate keys. Plan security before defining keys.
6. **Choice vs Lookup decision** — Use Lookup (not Choice) when: options change frequently, list is very long, users need to add options at runtime. Choices cannot be sorted and items cannot be added by users.

## Environment Variables

- Use **environment variables** instead of hardcoded values for any configuration that may differ across environments (API URLs, feature flags, thresholds, connection references)
- 6 types: Data source, JSON, Secret (Azure Key Vault), Text, Boolean, Decimal
- Include environment variable definitions in the plan's data model section
