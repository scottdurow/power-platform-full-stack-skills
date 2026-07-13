# Solutions & Application Lifecycle Management (ALM)

## Contents

- [The Publisher](#the-publisher)
- [The Solution Container](#the-solution-container)
- [Adding Components to Solutions](#adding-components-to-solutions)
- [ALM Best Practices](#alm-best-practices)
- [Token Acquisition](#token-acquisition)
- [Solution Import Options (Critical Distinction)](#solution-import-options-critical-distinction)
- [Managed vs Unmanaged Solutions](#managed-vs-unmanaged-solutions)
- [Managed Properties](#managed-properties)
- [Solution Versioning (Major.Minor.Build.Revision)](#solution-versioning-majorminorbuildrevision)
- [Solution Layering](#solution-layering)
- [Deployment Methods](#deployment-methods)
- [Configuration Migration Tool](#configuration-migration-tool)
- [Idempotent Script Pattern](#idempotent-script-pattern)

## The Publisher

The Publisher defines the customization prefix and option value prefix. Create it first.

**Entity Set:** `publishers`

### Discover Existing Publishers (Always Do This First)

Before creating a new publisher, query the environment for existing non-Microsoft publishers:

```powershell
$publishers = Invoke-RestMethod -Uri "$envUrl/api/data/v9.2/publishers?`$filter=customizationprefix ne 'none' and uniquename ne 'MicrosoftCorporation' and uniquename ne 'Microsoftdynamic'&`$select=publisherid,uniquename,friendlyname,customizationprefix&`$top=10" -Headers $headers

foreach ($p in $publishers.value) {
    Write-Host "  $($p.uniquename) (prefix: $($p.customizationprefix)_)"
}
```

If publishers exist, ask the user which to reuse. **Never create a new publisher without checking first** — one publisher can own many solutions.

**Never use the default `new_` prefix.** It provides no organizational identity, risks naming collisions, and signals the developer did not follow best practices.

The prefix is **effectively permanent** — existing components keep their prefix forever, even if you change the publisher later.

### Create Publisher

```http
POST [org-url]/api/data/v9.2/publishers
Content-Type: application/json; charset=utf-8
OData-Version: 4.0

{
  "friendlyname": "Contoso Corp",
  "uniquename": "contoso",
  "customizationprefix": "cnt",
  "customizationoptionvalueprefix": 10000,
  "description": "Publisher for Contoso Corp customizations"
}
```

**Key Properties:**

| Property | Description | Constraints |
|---|---|---|
| `uniquename` | System identifier | Immutable after creation |
| `customizationprefix` | Prepended to all schema names | 2-8 lowercase characters |
| `customizationoptionvalueprefix` | Numeric seed for option set values | Prevents collisions between publishers |

## The Solution Container

Solutions group components into deployable packages.

**Entity Set:** `solutions`

### Create Solution

```http
POST [org-url]/api/data/v9.2/solutions
Content-Type: application/json; charset=utf-8
OData-Version: 4.0

{
  "uniquename": "ContosoHRModule",
  "friendlyname": "Contoso HR Module",
  "version": "1.0.0.0",
  "description": "HR management module for Contoso",
  "publisherid@odata.bind": "/publishers({publisher-guid})"
}
```

**Key Properties:**

| Property | Description |
|---|---|
| `uniquename` | Immutable solution identifier |
| `version` | Format: `major.minor.build.revision` |
| `ismanaged` | Boolean -- managed (read-only in target) vs unmanaged |
| `publisherid` | Linked via `@odata.bind` annotation |

## Adding Components to Solutions

### Method 1: At Creation Time (Recommended)

Include the `MSCRM.SolutionUniqueName` header when creating any component:

```http
POST [org-url]/api/data/v9.2/EntityDefinitions
MSCRM.SolutionUniqueName: ContosoHRModule
Content-Type: application/json; charset=utf-8

{ ... table definition ... }
```

### Method 2: After Creation (AddSolutionComponent)

Add existing components to a solution:

```http
POST [org-url]/api/data/v9.2/AddSolutionComponent
Content-Type: application/json; charset=utf-8

{
  "ComponentId": "{component-guid}",
  "ComponentType": 1,
  "SolutionUniqueName": "ContosoHRModule",
  "AddRequiredComponents": false
}
```

**Component Type Codes:**

| Code | Type |
|---|---|
| 1 | Entity (Table) |
| 2 | Attribute (Column) |
| 3 | Relationship |
| 9 | Option Set |
| 10 | Entity Relationship |
| 24 | System Form |
| 26 | Saved Query (View) |
| 60 | System Form |
| 80 | App Module |
| 91 | Plugin Assembly |
| 92 | SDK Message Processing Step |

## ALM Best Practices

1. **Never create components in the Default Solution** -- always use `MSCRM.SolutionUniqueName`
2. **Use segmented solutions** -- break large projects into smaller architectural modules
3. **Version systematically** -- increment version on every change
4. **Use AddSolutionComponent** to construct patch or subset solutions
5. **Export/Import** for CI/CD -- use `ExportSolution` and `ImportSolution` actions for pipeline automation

## Token Acquisition

**IMPORTANT:** `pac auth token` does not exist. Use Azure CLI instead.

### Azure CLI Pattern

```powershell
# Login (one-time per session)
az login --tenant "[tenant-id]" --use-device-code

# Get token for Dataverse
$token = az account get-access-token `
    --resource "https://[org].crm6.dynamics.com/" `
    --tenant "[tenant-id]" `
    --query accessToken -o tsv

# Use in headers
$headers = @{
    "Authorization" = "Bearer $token"
    "Content-Type"  = "application/json; charset=utf-8"
    "OData-Version" = "4.0"
}
```

Tokens expire after ~1 hour. If a 401 is returned, get a fresh token and retry.

## Solution Import Options (Critical Distinction)

When importing a solution to a target environment, three options exist:

| Option | Behavior | When to Use |
|---|---|---|
| **Upgrade** | Adds, updates, AND deletes components not in new version | Standard deployment. Full replacement. |
| **Stage for Upgrade** | Creates a holding solution (`solutionName_upgrade`); you migrate data, then apply | When deleting tables that contain data |
| **Update** | Adds and updates ONLY; does NOT delete missing components | When you need to preserve components that were removed from source |

**IMPORTANT**: Always use **Upgrade** for standard deployments. Use **Stage for Upgrade** when you need to preserve data from tables being removed. Avoid **Update** unless you specifically need to keep divergent components.

## Managed vs Unmanaged Solutions

| Property | Unmanaged | Managed |
|---|---|---|
| Environment | Development only | Non-dev (test, production) |
| Deleting solution | Only removes solution record; components stay | Removes ALL components |
| Customization | Full access | Controlled by managed properties |
| Use case | Active development | Distribution/deployment |

## Managed Properties

Control what consumers of your managed solution can customize:

- **Tables**: Allow changing display name, creating new forms/views/charts, but NOT creating new columns
- **Columns**: Allow changing display name, requirement level, additional properties
- Set via Maker Portal on each component before exporting as managed

## Solution Versioning (Major.Minor.Build.Revision)

- **Patches**: Can only change Build and Revision numbers
- **Clone solution**: Can only change Major and Minor (Build/Revision reset to zero)
- Clone version must be >= base solution version

## Solution Layering

Order of precedence (highest to lowest):

1. Unmanaged customizations (Active layer)
2. Managed solution(s) — latest installed takes precedence
3. Default solution (System layer)

## Deployment Methods

1. **Manual export/import** — via Maker Portal (for both technical and citizen developers)
2. **Power Platform Build Tools** — Azure DevOps CI/CD pipelines
3. **Power Platform CLI** — `pac solution export`, `pac solution import` from terminal
4. **Power Platform Pipelines** — Low-code, citizen-developer-friendly, built-in
   - Requires all environments have Dataverse database
   - Target environments must be managed environments
   - Max 7 stages per pipeline

## Configuration Migration Tool

- Solution export/import does NOT include data
- Never recreate master data manually (generates new GUIDs, breaks code references)
- Use the **Configuration Migration tool** from the Power Platform SDK for data migration
- Also supports Excel export/import for simpler scenarios

## Idempotent Script Pattern

Always check if a resource exists before creating it. This allows safe re-runs after partial failures.

```powershell
function Ensure-Entity {
    param([string]$LogicalName, [hashtable]$Payload)

    try {
        $existing = Invoke-RestMethod -Uri "$baseUrl/EntityDefinitions(LogicalName='$LogicalName')" `
            -Headers $headers -Method GET
        Write-Host "Table '$LogicalName' already exists, skipping."
        return $existing.MetadataId
    } catch {
        if ($_.Exception.Response.StatusCode -eq 404) {
            Write-Host "Creating table '$LogicalName'..."
            $result = Invoke-RestMethod -Uri "$baseUrl/EntityDefinitions" `
                -Headers $headers -Method POST -Body ($Payload | ConvertTo-Json -Depth 20)
            Write-Host "Created table '$LogicalName'."
            return $result.MetadataId
        }
        throw
    }
}
```

> **Query-before-act is the idempotency the [Provisioning Standard](../../powerplatform-alm/resources/provisioning-standard.md) requires.** The create-if-missing pattern above (probe by name, create only on 404, otherwise return the existing id) is exactly how a provisioning **apply** stays idempotent and reports `AlreadyProvisioned` on re-run. Mind the scope boundary, though: a **solution is not a provisioned resource** — it is *built → packaged → deployed* (`pac solution import`), which the standard classes as **deploy** and keeps local to this skill (§1.1). Provisioning covers only the infrastructure a solution is deployed *into* (environment, settings, connections).

## Mandatory Session Closing: Pull to Repo

**After every metadata session, perform the pull-to-repo sequence.** This is not optional — work that exists only in the environment is lost if the environment is reset.

```powershell
# 1. Verify components are in the solution
pac solution list-components --solutionUniqueName <SOLUTION_NAME> --environment $envUrl

# 2. Export unmanaged solution
pac solution export --name <SOLUTION_NAME> --path ./solutions/<SOLUTION_NAME>.zip --managed false

# 3. Unpack into editable source files
pac solution unpack --zipfile ./solutions/<SOLUTION_NAME>.zip --folder ./solutions/<SOLUTION_NAME> --packagetype Unmanaged

# 4. Delete the zip (unpacked folder is the source of truth)
Remove-Item ./solutions/<SOLUTION_NAME>.zip

# 5. Commit
git add ./solutions/<SOLUTION_NAME>
git commit -m "feat: <description of changes>"
git push
```

**The repo is always the source of truth.** If you used the `MSCRM.SolutionUniqueName` header during creation, verify components were added before exporting — a misspelled header silently creates components in the default solution instead.
