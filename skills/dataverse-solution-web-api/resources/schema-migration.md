````markdown
# Schema Evolution — Dataverse Design Changes Over Time

## Contents

- [What Can and Cannot Change](#what-can-and-cannot-change)
- [Safe Migration Strategies](#safe-migration-strategies)
- [Solution Upgrade Patterns](#solution-upgrade-patterns)
- [Versioned Data Migrations](#versioned-data-migrations)
- [Environment-Specific Considerations](#environment-specific-considerations)
- [Schema Evolution Checklist](#schema-evolution-checklist)
Guide for evolving a Dataverse schema after initial creation. Covers what can change, what's permanent, safe migration strategies, and solution upgrade patterns.

## What Can and Cannot Change

### Permanent (NEVER Changeable)

| Decision | Why It's Permanent | Impact |
|----------|-------------------|--------|
| **Column data type** | Dataverse stores data in typed storage; changing type would require data conversion the platform doesn't support | Must create new column, migrate data, update all references, delete old column |
| **Table logical name** | Used in all API URLs, plugin registrations, Power Automate triggers, security roles, formulas | Renaming requires recreating the entire table and all dependencies |
| **Table ownership type** | Organization-owned vs User/Team-owned determines the entire security model, sharing, and views | Must recreate table — no migration path |
| **Notes/Activities support** | Table creation flag that provisions relationship to annotation/activitypointer tables | Cannot add file attachment support after creation |
| **Column logical name** | Like table logical name — baked into all code references | Must create new column, migrate, update references |
| **Publisher prefix** | Set when creating the publisher; applies to all components created under it | Cannot change prefix after publisher creation |

### Changeable (Safe to Modify)

| Property | How to Change | Notes |
|----------|--------------|-------|
| **Display names** (table, column) | PATCH metadata | No code impact — logical names stay the same |
| **Column max length** | PATCH `MaxLength` on string attributes | Can increase; decreasing may truncate existing data |
| **Column required level** | PATCH `RequiredLevel` | `None` → `Recommended` → `ApplicationRequired` |
| **Column description** | PATCH `Description` | Informational only |
| **Option set items** | Add new items anytime; delete with caution | Deleted items show raw numeric ID on existing records |
| **Form layout** | Update FormXml | Publish required |
| **View columns/filters** | Update FetchXml + LayoutXml | Publish required; keep them in sync |
| **Relationships** | Add new relationships anytime | Cannot change relationship type (1:N ↔ N:N) |
| **Business rules** | Add/modify/deactivate | Publish required |
| **Security roles** | Modify privileges anytime | Changes apply immediately to online users |

### Changeable with Risk

| Property | Risk | Mitigation |
|----------|------|------------|
| **Deleting a column** | Data loss — all values in that column are permanently destroyed | Export data first; verify no code references remain |
| **Deleting choice items** | Existing records show raw numeric ID | Query for records using the value before deleting |
| **Changing column from optional → required** | Existing records with null values block bulk operations and imports | Backfill nulls before changing requirement level |
| **Changing decimal precision** | Reducing precision truncates existing values | Only increase precision; never decrease |

---

## Safe Migration Strategies

### Adding a New Column

The simplest schema change. No data migration needed.

```powershell
# Add column via Web API
$body = @{
    "@odata.type" = "Microsoft.Dynamics.CRM.StringAttributeMetadata"
    SchemaName = "cnt_NewColumn"
    DisplayName = @{ "@odata.type" = "Microsoft.Dynamics.CRM.Label"; LocalizedLabels = @(@{ "@odata.type" = "Microsoft.Dynamics.CRM.LocalizedLabel"; Label = "New Column"; LanguageCode = 1033 }) }
    RequiredLevel = @{ Value = "None" }
    MaxLength = 200
} | ConvertTo-Json -Depth 10

Invoke-RestMethod -Uri "$baseUrl/EntityDefinitions(LogicalName='cnt_mytable')/Attributes" `
    -Headers $headers -Method POST -Body $body -ContentType "application/json; charset=utf-8"
```

**Checklist:**
- [ ] Add column to solution (`MSCRM.SolutionUniqueName` header)
- [ ] Update forms to display the new column
- [ ] Update views if the column should appear in lists
- [ ] Update `Webapi/<table>/fields` site setting (Power Pages only)
- [ ] Update table permission fields if Power Pages uses Web API
- [ ] Publish XML
- [ ] Update frontend types and mappers

### Replacing a Column (Type Change)

Since data types are permanent, a type change requires a 5-step migration:

1. **Create new column** with the correct type and a temporary name
2. **Migrate data** — script that reads old column, transforms, writes to new column
3. **Update all references** — code, views, forms, business rules, plugins, Power Automate flows
4. **Delete old column** (after confirming no remaining references)
5. **Rename new column** display name to match the original (logical name will differ)

```powershell
# Example: Migrating cnt_zipcode from Whole Number to String
# Step 1: Create new string column
$body = @{
    "@odata.type" = "Microsoft.Dynamics.CRM.StringAttributeMetadata"
    SchemaName = "cnt_ZipCodeText"
    DisplayName = @{ "@odata.type" = "Microsoft.Dynamics.CRM.Label"; LocalizedLabels = @(@{ "@odata.type" = "Microsoft.Dynamics.CRM.LocalizedLabel"; Label = "Zip Code (New)"; LanguageCode = 1033 }) }
    RequiredLevel = @{ Value = "None" }
    MaxLength = 20
} | ConvertTo-Json -Depth 10

Invoke-RestMethod -Uri "$baseUrl/EntityDefinitions(LogicalName='cnt_customer')/Attributes" `
    -Headers $headers -Method POST -Body $body -ContentType "application/json; charset=utf-8"

# Step 2: Migrate data (batch — process in pages of 50)
$records = Invoke-RestMethod -Uri "$baseUrl/cnt_customers?`$select=cnt_customerid,cnt_zipcode&`$filter=cnt_zipcode ne null&`$top=50" -Headers $headers
foreach ($record in $records.value) {
    $padded = $record.cnt_zipcode.ToString().PadLeft(5, '0')
    $update = @{ cnt_zipcodetext = $padded } | ConvertTo-Json
    Invoke-RestMethod -Uri "$baseUrl/cnt_customers($($record.cnt_customerid))" `
        -Headers $headers -Method PATCH -Body $update -ContentType "application/json; charset=utf-8"
}
# Continue with @odata.nextLink until all records are migrated
```

### Adding a Relationship

Relationships can always be added. Choose the type carefully — you cannot change 1:N to N:N later.

**Decision guide:**
- **1:N** — One parent, many children (e.g., Account → Contacts). Default choice.
- **N:N** — Many-to-many (e.g., Contact ↔ Skill). Creates a hidden intersection table.
- **Lookup column** — Created automatically by 1:N. The "many" side gets a lookup column pointing to the "one" side.

### Removing a Column

**WARNING**: Deleting a column destroys all data in that column across all records. No undo.

**Pre-deletion checklist:**
- [ ] Export the column's data as a backup
- [ ] Search codebase for the column's logical name
- [ ] Check views that display or filter by this column
- [ ] Check forms that include this column
- [ ] Check business rules that reference this column
- [ ] Check plugins that read/write this column
- [ ] Check Power Automate flows that use this column
- [ ] Check calculated/rollup columns that depend on this column
- [ ] Remove from solution components before deleting

---

## Solution Upgrade Patterns

### Upgrade vs Update — When to Use Each

| Scenario | Strategy | Why |
|----------|----------|-----|
| Regular release to production | **Upgrade** (Overwrite) | Clean parity — removes deleted components |
| Hotfix / patch | **Update** (Additive) | No risk of removing components; fast |
| Removing tables/columns with data | **Stage for Upgrade** | Lets you migrate data before deletion applies |
| Adding new components only | **Update** (Additive) | No removals needed; safest option |

### Stage for Upgrade Workflow

Use when a solution upgrade would delete components that contain data in the target:

1. **Export** the new solution version from dev
2. **Import** with "Stage for Upgrade" option — creates a holding solution
3. **Migrate data** from components that will be deleted (old table/column → new table/column)
4. **Apply Upgrade** — merges the holding solution and removes deprecated components
5. **Verify** — confirm data integrity and no orphaned references

### Version Numbering

Use semantic versioning: `MAJOR.MINOR.PATCH.BUILD`

| Change Type | Version Bump | Example |
|-------------|-------------|---------|
| New tables, breaking schema changes | MAJOR | 2.0.0.0 |
| New columns, new views, new forms | MINOR | 1.1.0.0 |
| Bug fixes, form tweaks, view reordering | PATCH | 1.0.1.0 |
| CI/CD build number | BUILD | 1.0.1.42 |

---

## Versioned Data Migrations

Schema changes often require **data migrations** — backfilling new columns, transforming values, seeding reference data, or repointing relationships. These migrations must be **versioned, ordered, and idempotent** — managed as first-class ALM artifacts alongside solutions, not run ad-hoc.

This follows the same principle as Entity Framework migrations, Flyway, Liquibase, or Django migrations: the target environment tracks its current version, and the pipeline applies all pending migrations in order.

### Architecture

```
repo/
  migrations/
    migration-manifest.json        ← ordered list of migrations + metadata
    001_seed-status-options.ps1     ← first migration
    002_backfill-zipcode-text.ps1   ← second migration
    003_migrate-category-lookup.ps1 ← third migration
    ...
  scripts/
    Invoke-Migrations.ps1           ← runner: detects version, applies pending
```

### Migration Manifest

The manifest is the single source of truth for migration ordering:

```json
{
  "schemaVersionTable": "cnt_SchemaVersion",
  "schemaVersionEntitySet": "cnt_schemaversions",
  "migrations": [
    {
      "version": "001",
      "name": "seed-status-options",
      "script": "001_seed-status-options.ps1",
      "description": "Seed initial status choice values",
      "idempotent": true
    },
    {
      "version": "002",
      "name": "backfill-zipcode-text",
      "script": "002_backfill-zipcode-text.ps1",
      "description": "Migrate zip codes from Whole Number to Text column",
      "idempotent": true
    },
    {
      "version": "003",
      "name": "migrate-category-lookup",
      "script": "003_migrate-category-lookup.ps1",
      "description": "Replace category choice with lookup to new Category table",
      "idempotent": true
    }
  ]
}
```

### Version Tracking Table

Create a `SchemaVersion` table in Dataverse (organization-owned) to track which migrations have been applied to each environment:

| Column | Type | Purpose |
|--------|------|---------|
| `cnt_version` | String (PK / Alternate Key) | Migration version number (e.g., `"001"`) |
| `cnt_name` | String (Primary Name) | Human-readable migration name |
| `cnt_appliedon` | DateTime | When the migration was applied |
| `cnt_appliedby` | String | Pipeline run ID or user who applied it |
| `cnt_status` | Choice (Success / Failed / Skipped) | Outcome |
| `cnt_duration` | Whole Number | Execution time in seconds |
| `cnt_notes` | Multiline Text | Error messages or contextual notes |

This table ships inside the solution so it exists in every environment.

### Migration Runner Script

The runner detects the current version and applies all pending migrations in order:

```powershell
# Invoke-Migrations.ps1
# Called by the deployment pipeline AFTER solution import
param(
    [string]$BaseUrl,        # e.g. https://org.api.crm.dynamics.com/api/data/v9.2
    [hashtable]$Headers,     # Auth headers
    [string]$ManifestPath = "./migrations/migration-manifest.json"
)

$manifest = Get-Content $ManifestPath | ConvertFrom-Json
$entitySet = $manifest.schemaVersionEntitySet

# 1. Get already-applied versions from target environment
try {
    $applied = Invoke-RestMethod -Uri "$BaseUrl/$entitySet?`$select=cnt_version,cnt_status&`$filter=cnt_status eq 1" `
        -Headers $Headers -Method GET
    $appliedVersions = $applied.value | ForEach-Object { $_.cnt_version }
} catch {
    # Table may not exist yet (first deployment) — treat as empty
    $appliedVersions = @()
}

Write-Host "Applied versions: $($appliedVersions -join ', ')"

# 2. Determine pending migrations (in manifest order)
$pending = $manifest.migrations | Where-Object { $_.version -notin $appliedVersions }

if ($pending.Count -eq 0) {
    Write-Host "No pending migrations. Environment is up to date."
    return
}

Write-Host "Pending migrations: $($pending.Count)"

# 3. Apply each migration in order
foreach ($migration in $pending) {
    Write-Host "Applying migration $($migration.version): $($migration.name)..."
    $startTime = Get-Date

    try {
        # Execute the migration script
        & "./migrations/$($migration.script)" -BaseUrl $BaseUrl -Headers $Headers

        $duration = [int](New-TimeSpan -Start $startTime -End (Get-Date)).TotalSeconds

        # Record success
        $record = @{
            cnt_version = $migration.version
            cnt_name = $migration.name
            cnt_appliedon = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
            cnt_appliedby = $env:BUILD_BUILDID ?? "manual"
            cnt_status = 1  # Success
            cnt_duration = $duration
        } | ConvertTo-Json

        Invoke-RestMethod -Uri "$BaseUrl/$entitySet" -Headers $Headers `
            -Method POST -Body $record -ContentType "application/json; charset=utf-8"

        Write-Host "  Migration $($migration.version) applied successfully ($duration s)"
    } catch {
        # Record failure and STOP — do not continue with subsequent migrations
        $record = @{
            cnt_version = $migration.version
            cnt_name = $migration.name
            cnt_appliedon = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
            cnt_appliedby = $env:BUILD_BUILDID ?? "manual"
            cnt_status = 2  # Failed
            cnt_notes = $_.Exception.Message
        } | ConvertTo-Json

        try {
            Invoke-RestMethod -Uri "$BaseUrl/$entitySet" -Headers $Headers `
                -Method POST -Body $record -ContentType "application/json; charset=utf-8"
        } catch { }

        Write-Error "Migration $($migration.version) FAILED: $($_.Exception.Message)"
        Write-Error "Stopping migration pipeline. Fix the issue and re-run."
        exit 1
    }
}

Write-Host "All migrations applied successfully."
```

### Writing Migration Scripts

Each migration script is a standalone PowerShell file that receives `$BaseUrl` and `$Headers`:

```powershell
# 002_backfill-zipcode-text.ps1
param(
    [string]$BaseUrl,
    [hashtable]$Headers
)

# Idempotent: only process records where the new column is still null
$filter = "`$select=cnt_customerid,cnt_zipcode&`$filter=cnt_zipcodetext eq null and cnt_zipcode ne null&`$top=200"
$uri = "$BaseUrl/cnt_customers?$filter"
$totalMigrated = 0

do {
    $response = Invoke-RestMethod -Uri $uri -Headers $Headers -Method GET

    foreach ($record in $response.value) {
        $padded = $record.cnt_zipcode.ToString().PadLeft(5, '0')
        $update = @{ cnt_zipcodetext = $padded } | ConvertTo-Json
        Invoke-RestMethod -Uri "$BaseUrl/cnt_customers($($record.cnt_customerid))" `
            -Headers $Headers -Method PATCH -Body $update -ContentType "application/json; charset=utf-8"
        $totalMigrated++
    }

    $uri = $response.'@odata.nextLink'
} while ($uri)

Write-Host "  Migrated $totalMigrated zip code records"
```

### Migration Rules

1. **Every migration must be idempotent.** Running it twice on the same environment must produce the same result. Use `WHERE new_column IS NULL` guards, check-before-write patterns, or upsert-by-alternate-key.
2. **Migrations are append-only.** Never edit a migration that has already been applied to any environment. Create a new migration to fix or adjust.
3. **Migrations run in strict order.** The manifest defines the order. The runner applies them sequentially. A failure stops the pipeline — it does not skip ahead.
4. **Migrations run AFTER solution import.** The deployment pipeline must: (1) import the managed solution (which may add new tables/columns), then (2) run pending migrations against the new schema.
5. **Each migration is a single responsibility.** One migration = one logical change. Don't bundle unrelated changes.
6. **Test migrations against production-like data.** A migration that works on 10 dev records may timeout on 100,000 production records. Test with realistic volumes.
7. **Include the SchemaVersion table in the solution.** It must exist in every environment before the runner can track versions.
8. **Script files use PowerShell.** Keep migrations as simple procedural scripts — no framework dependencies beyond the Dataverse Web API.
9. **Store migrations in source control alongside the solution.** They are versioned artifacts, not throwaway scripts.
10. **Pipeline failures are blocking.** If a migration fails, the deployment is incomplete. Do not proceed to the next pipeline stage until the migration issue is resolved.

### Pipeline Integration

Add the migration runner as a post-import step in your CI/CD pipeline:

```yaml
# Azure DevOps example (simplified)
stages:
  - stage: Deploy
    jobs:
      - job: ImportSolution
        steps:
          - task: PowerPlatformImportSolution@2
            inputs:
              authenticationType: ServicePrincipal
              PowerPlatformSPN: $(ServiceConnection)
              SolutionInputFile: $(Build.ArtifactStagingDirectory)/solution.zip
              ImportType: Upgrade

          - task: PowerShell@2
            displayName: Run Data Migrations
            inputs:
              filePath: scripts/Invoke-Migrations.ps1
              arguments: >
                -BaseUrl "$(DataverseUrl)/api/data/v9.2"
                -Headers @{ Authorization = "Bearer $(AccessToken)"; 'OData-MaxVersion' = '4.0'; 'OData-Version' = '4.0' }
```

### When to Create a Migration

| Schema Change | Migration Needed? | Example |
|---------------|-------------------|---------|
| Add optional column | **No** — no existing data to handle | Adding `cnt_middlename` |
| Add required column | **Yes** — backfill default values | Backfill `cnt_status = 1` for all existing records |
| Change column type (via new column) | **Yes** — copy and transform data | Whole Number → Text for zip codes |
| Replace Choice with Lookup | **Yes** — map old choice values to new lookup records | Category choice → Category table |
| Seed reference data | **Yes** — create initial records | Status reasons, dropdown options, config records |
| Add relationship to existing data | **Maybe** — backfill lookup values if existing records need linking | Set `cnt_category` lookup on existing products |
| Remove a column | **No** (but export data first as backup) | Deleting deprecated `cnt_oldfield` |
| Rename display name | **No** — metadata only, no data impact | "Zip Code" → "Postal Code" |

---

## Environment-Specific Considerations

### Dev → Test → Prod Pipeline

| Environment | Data | Solution Import | Notes |
|-------------|------|----------------|-------|
| **Dev** | Test data, can be reset | Source of truth — export from here | Use unmanaged solution |
| **Test/UAT** | Subset of production-like data | Import **managed** solutions | Test with real data volumes |
| **Production** | Real data — handle with care | Import **managed** solutions | Always use Stage for Upgrade if removing components |

### Reference Data Migration

Solutions don't include record data. For configuration/reference records:

1. Use **Configuration Migration Tool** (preserves GUIDs)
2. NEVER recreate reference data manually in target — new GUIDs break all relationships
3. Export from source → import to target with the same tool
4. Include environment-specific records in deployment runbook

---

## Schema Evolution Checklist

When planning a schema change, work through this checklist:

- [ ] **Is the change permanent?** Check the "Permanent" table above
- [ ] **Will existing data be affected?** Null backfills, type conversions, truncations
- [ ] **Are there downstream dependencies?** Plugins, flows, JS, formulas, views, forms
- [ ] **Does the Power Pages site need updating?** Site settings, table permissions, frontend types
- [ ] **Does the Code App need updating?** Run `pac code add-data-source` to regenerate types; update IoC interfaces and mappers
- [ ] **Does the solution need re-exporting?** All changes must be in an unmanaged solution before export
- [ ] **Is a data migration script needed?** For type changes, column renames, or reference data
- [ ] **Has it been tested in a non-production environment first?** NEVER make schema changes directly in production
````
