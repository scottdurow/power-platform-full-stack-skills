# Dataverse Schema Creation Script Templates

Reusable PowerShell helper functions and patterns for programmatic Dataverse schema setup.
All functions are **idempotent** — safe to re-run without creating duplicates.

## Auth Preamble

Every schema script starts with this block. Replace `$EnvUrl` and `$SolutionName`:

```powershell
$EnvUrl = "https://<your-org>.crm.dynamics.com"
$SolutionName = "<YourSolutionUniqueName>"

$token = az account get-access-token --resource $EnvUrl --query accessToken -o tsv
$headers = @{
  Authorization                = "Bearer $token"
  "Content-Type"               = "application/json; charset=utf-8"
  Accept                       = "application/json"
  "OData-MaxVersion"           = "4.0"
  "OData-Version"              = "4.0"
  "MSCRM.SolutionUniqueName"   = $SolutionName
}
# Headers without solution context (for reads/checks):
$headersNoSolution = @{
  Authorization                = "Bearer $token"
  "Content-Type"               = "application/json; charset=utf-8"
  Accept                       = "application/json"
  "OData-MaxVersion"           = "4.0"
  "OData-Version"              = "4.0"
}
```

> **Always use `-UseBasicParsing`** with `Invoke-WebRequest` to avoid IE engine dependency.

---

## Helper Functions

### New-Label (Localized Label)

Required for every `DisplayName`, `Description`, and option `Label`:

```powershell
function New-Label([string]$text) {
  @{
    "@odata.type"   = "Microsoft.Dynamics.CRM.Label"
    LocalizedLabels = @(@{
      "@odata.type" = "Microsoft.Dynamics.CRM.LocalizedLabel"
      Label         = $text
      LanguageCode  = 1033
    })
  }
}
```

### New-Option (Option Set Value)

Creates an option for global/local option sets:

```powershell
function New-Option([int]$value, [string]$label) {
  @{
    Value = $value
    Label = New-Label $label
  }
}
```

---

## Global Option Set Creation (Idempotent)

```powershell
function Create-GlobalOptionSet([string]$name, [string]$displayName, [array]$options) {
  try {
    $check = Invoke-RestMethod `
      -Uri "$EnvUrl/api/data/v9.2/GlobalOptionSetDefinitions(Name='$name')?`$select=MetadataId" `
      -Headers $headers -ErrorAction Stop
    Write-Host "[SKIP] Option set '$name' already exists: $($check.MetadataId)"
    return $check.MetadataId
  } catch {}

  $body = @{
    "@odata.type" = "Microsoft.Dynamics.CRM.OptionSetMetadata"
    Name          = $name
    DisplayName   = New-Label $displayName
    IsGlobal      = $true
    OptionSetType = "Picklist"
    Options       = $options
  } | ConvertTo-Json -Depth 10

  $resp = Invoke-WebRequest `
    -Uri "$EnvUrl/api/data/v9.2/GlobalOptionSetDefinitions" `
    -Headers $headers -Method Post -Body $body -UseBasicParsing
  $entityId = $resp.Headers["OData-EntityId"]
  if ($entityId -is [array]) { $entityId = $entityId[0] }
  $id = ($entityId -replace '.*\(','') -replace '\)',''
  Write-Host "[OK] Created option set '$name': $id"
  return $id
}
```

**Usage:**

```powershell
Create-GlobalOptionSet "prefix_status" "Status" @(
  (New-Option 100000000 "Draft"),
  (New-Option 100000001 "Active"),
  (New-Option 100000002 "Closed")
)
```

---

## Table Creation (Idempotent)

```powershell
function Create-Table(
    [string]$schemaName,
    [string]$singular,
    [string]$plural,
    [string]$ownership,
    [bool]$hasNotes,
    [bool]$hasActivities,
    [hashtable]$primaryAttr
) {
  $logicalName = $schemaName.ToLower()
  try {
    $check = Invoke-RestMethod `
      -Uri "$EnvUrl/api/data/v9.2/EntityDefinitions(LogicalName='$logicalName')?`$select=MetadataId" `
      -Headers $headersNoSolution -ErrorAction Stop
    Write-Host "[SKIP] Table $logicalName already exists: $($check.MetadataId)"
    return
  } catch {}

  $body = @{
    "@odata.type"         = "Microsoft.Dynamics.CRM.EntityMetadata"
    SchemaName            = $schemaName
    DisplayName           = New-Label $singular
    DisplayCollectionName = New-Label $plural
    Description           = New-Label "$singular entity"
    OwnershipType         = $ownership
    HasNotes              = $hasNotes
    HasActivities         = $hasActivities
    IsActivity            = $false
    IsAuditEnabled        = @{ Value = $true }
    Attributes            = @($primaryAttr)
  } | ConvertTo-Json -Depth 10

  try {
    Invoke-WebRequest `
      -Uri "$EnvUrl/api/data/v9.2/EntityDefinitions" `
      -Headers $headers -Method Post -Body $body -UseBasicParsing | Out-Null
    Write-Host "[OK] Created table $logicalName"
  } catch {
    Write-Host "[ERROR] Failed to create $logicalName : $($_.Exception.Message)"
    if ($_.ErrorDetails.Message) { Write-Host "  Detail: $($_.ErrorDetails.Message)" }
  }
}
```

**Usage:**

```powershell
Create-Table "prefix_Project" "Project" "Projects" "UserOwned" $true $false @{
  "@odata.type"  = "Microsoft.Dynamics.CRM.StringAttributeMetadata"
  SchemaName     = "prefix_name"
  DisplayName    = New-Label "Project Name"
  IsPrimaryName  = $true
  RequiredLevel  = @{ Value = "ApplicationRequired" }
  MaxLength      = 200
  FormatName     = @{ Value = "Text" }
}
```

---

## Column Creation (Idempotent)

```powershell
function Add-Column([string]$tableName, [hashtable]$def) {
  $schemaName = $def.SchemaName
  try {
    $check = Invoke-RestMethod `
      -Uri "$EnvUrl/api/data/v9.2/EntityDefinitions(LogicalName='$tableName')/Attributes?`$filter=LogicalName eq '$($schemaName.ToLower())'&`$select=MetadataId" `
      -Headers $headersNoSolution -ErrorAction Stop
    if ($check.value.Count -gt 0) {
      Write-Host "[SKIP] Column $tableName.$schemaName already exists"
      return
    }
  } catch {}
  $body = $def | ConvertTo-Json -Depth 10
  try {
    Invoke-WebRequest `
      -Uri "$EnvUrl/api/data/v9.2/EntityDefinitions(LogicalName='$tableName')/Attributes" `
      -Headers $headers -Method Post -Body $body -UseBasicParsing | Out-Null
    Write-Host "[OK] Created column $tableName.$schemaName"
  } catch {
    Write-Host "[ERROR] Failed to create $tableName.$schemaName : $($_.Exception.Message)"
    if ($_.ErrorDetails.Message) { Write-Host "  Detail: $($_.ErrorDetails.Message)" }
  }
}
```

**Usage (common column types):**

```powershell
# String column
Add-Column "prefix_project" @{
  "@odata.type" = "Microsoft.Dynamics.CRM.StringAttributeMetadata"
  SchemaName    = "prefix_code"
  DisplayName   = New-Label "Project Code"
  RequiredLevel = @{ Value = "ApplicationRequired" }
  MaxLength     = 50
  FormatName    = @{ Value = "Text" }
}

# Integer column (NOTE: DefaultValue NOT supported via API)
Add-Column "prefix_project" @{
  "@odata.type" = "Microsoft.Dynamics.CRM.IntegerAttributeMetadata"
  SchemaName    = "prefix_priority"
  DisplayName   = New-Label "Priority"
  RequiredLevel = @{ Value = "None" }
  MinValue      = 1
  MaxValue      = 10
}

# Decimal column (use for precision > 5; Double max is 5)
Add-Column "prefix_project" @{
  "@odata.type" = "Microsoft.Dynamics.CRM.DecimalAttributeMetadata"
  SchemaName    = "prefix_latitude"
  DisplayName   = New-Label "Latitude"
  RequiredLevel = @{ Value = "None" }
  Precision     = 6
  MinValue      = -90
  MaxValue      = 90
}

# Boolean column
Add-Column "prefix_project" @{
  "@odata.type"  = "Microsoft.Dynamics.CRM.BooleanAttributeMetadata"
  SchemaName     = "prefix_isactive"
  DisplayName    = New-Label "Is Active"
  RequiredLevel  = @{ Value = "None" }
  DefaultValue   = $true
  OptionSet      = @{
    TrueOption  = @{ Value = 1; Label = New-Label "Yes" }
    FalseOption = @{ Value = 0; Label = New-Label "No" }
  }
}

# Memo (multiline text)
Add-Column "prefix_project" @{
  "@odata.type" = "Microsoft.Dynamics.CRM.MemoAttributeMetadata"
  SchemaName    = "prefix_description"
  DisplayName   = New-Label "Description"
  RequiredLevel = @{ Value = "None" }
  MaxLength     = 10000
  Format        = "Text"
}

# Money column
Add-Column "prefix_project" @{
  "@odata.type"  = "Microsoft.Dynamics.CRM.MoneyAttributeMetadata"
  SchemaName     = "prefix_budget"
  DisplayName    = New-Label "Budget"
  RequiredLevel  = @{ Value = "None" }
  PrecisionSource = 2
}

# DateTime column
Add-Column "prefix_project" @{
  "@odata.type" = "Microsoft.Dynamics.CRM.DateTimeAttributeMetadata"
  SchemaName    = "prefix_startdate"
  DisplayName   = New-Label "Start Date"
  RequiredLevel = @{ Value = "None" }
  Format        = "DateOnly"
  DateTimeBehavior = @{ Value = "DateOnly" }
}

# AutoNumber column
Add-Column "prefix_project" @{
  "@odata.type"    = "Microsoft.Dynamics.CRM.StringAttributeMetadata"
  SchemaName       = "prefix_autonumber"
  DisplayName      = New-Label "Reference Number"
  RequiredLevel    = @{ Value = "None" }
  MaxLength        = 100
  AutoNumberFormat = "PRJ-{SEQNUM:5}"
}
```

---

## Relationship Creation (Idempotent)

```powershell
function Create-Relationship([hashtable]$def) {
  $schemaName = $def.SchemaName
  try {
    $check = Invoke-RestMethod `
      -Uri "$EnvUrl/api/data/v9.2/RelationshipDefinitions?`$filter=SchemaName eq '$schemaName'&`$select=MetadataId" `
      -Headers $headersNoSolution -ErrorAction Stop
    if ($check.value.Count -gt 0) {
      Write-Host "[SKIP] Relationship $schemaName already exists"
      return
    }
  } catch {}
  $body = $def | ConvertTo-Json -Depth 10
  try {
    Invoke-WebRequest `
      -Uri "$EnvUrl/api/data/v9.2/RelationshipDefinitions" `
      -Headers $headers -Method Post -Body $body -UseBasicParsing | Out-Null
    Write-Host "[OK] Created relationship $schemaName"
  } catch {
    Write-Host "[ERROR] Failed to create relationship $schemaName : $($_.Exception.Message)"
    if ($_.ErrorDetails.Message) { Write-Host "  Detail: $($_.ErrorDetails.Message)" }
  }
}
```

**Usage (1:N):**

```powershell
Create-Relationship @{
  "@odata.type"  = "Microsoft.Dynamics.CRM.OneToManyRelationshipMetadata"
  SchemaName     = "prefix_parent_child"
  ReferencedEntity = "prefix_parent"
  ReferencingEntity = "prefix_child"
  Lookup         = @{
    "@odata.type" = "Microsoft.Dynamics.CRM.LookupAttributeMetadata"
    SchemaName    = "prefix_ParentId"
    DisplayName   = New-Label "Parent"
    RequiredLevel = @{ Value = "ApplicationRequired" }
  }
  CascadeConfiguration = @{
    Assign   = "NoCascade"; Delete   = "RemoveLink"
    Merge    = "NoCascade"; Reparent = "NoCascade"
    Share    = "NoCascade"; Unshare  = "NoCascade"
    RollupView = "NoCascade"
  }
}
```

---

## Alternate Key Creation (Idempotent)

```powershell
$keys = Invoke-RestMethod `
  -Uri "$EnvUrl/api/data/v9.2/EntityDefinitions(LogicalName='prefix_project')/Keys" `
  -Headers $headersNoSolution
$existing = $keys.value | Where-Object { $_.SchemaName -eq "prefix_code" }
if ($existing) {
  Write-Host "[SKIP] Alternate key 'prefix_code' already exists"
} else {
  $keyBody = @{
    SchemaName    = "prefix_code"
    DisplayName   = New-Label "Code Key"
    KeyAttributes = @("prefix_code")
  } | ConvertTo-Json -Depth 10
  Invoke-WebRequest `
    -Uri "$EnvUrl/api/data/v9.2/EntityDefinitions(LogicalName='prefix_project')/Keys" `
    -Headers $headers -Method Post -Body $keyBody -UseBasicParsing | Out-Null
  Write-Host "[OK] Created alternate key 'prefix_code'"
}
```

---

## Environment Variable Creation (Idempotent)

```powershell
function Create-EnvVar(
    [string]$schemaName,
    [string]$displayName,
    [string]$description,
    [int]$type,           # 100000000=String, 100000001=Number, 100000002=Boolean,
                          # 100000003=JSON, 100000004=Data Source, 100000005=Secret
    [string]$defaultValue
) {
  $check = Invoke-RestMethod `
    -Uri "$EnvUrl/api/data/v9.2/environmentvariabledefinitions?`$filter=schemaname eq '$schemaName'&`$select=environmentvariabledefinitionid" `
    -Headers $headersNoSolution
  if ($check.value.Count -gt 0) {
    Write-Host "[SKIP] Environment variable '$schemaName' already exists"
    return
  }
  $body = @{
    schemaname   = $schemaName
    displayname  = $displayName
    description  = $description
    type         = $type
    defaultvalue = $defaultValue
  } | ConvertTo-Json -Depth 5
  Invoke-WebRequest `
    -Uri "$EnvUrl/api/data/v9.2/environmentvariabledefinitions" `
    -Headers $headers -Method Post -Body $body -UseBasicParsing | Out-Null
  Write-Host "[OK] Created environment variable '$schemaName'"
}
```

**Usage:**

```powershell
Create-EnvVar "prefix_AzureMapsKey" "Azure Maps Key" "API key for maps" 100000000 ""
Create-EnvVar "prefix_MaxResults"   "Max Results"     "Pagination limit"  100000001 "50"
```

---

## Gotchas

1. **Columns created immediately after table creation may fail** — Dataverse needs a moment to provision the table. Add `Start-Sleep -Seconds 2` after `Create-Table` or retry column creation in a separate script.
2. **`DoubleAttributeMetadata` max precision is 5** — Use `DecimalAttributeMetadata` for precision 6+.
3. **`IntegerAttributeMetadata` does not support `DefaultValue`** via Web API — set it in the Maker Portal or via a plugin.
4. **PowerShell `ConvertTo-Json` default depth is 2** — Always pass `-Depth 10` for nested Dataverse payloads.
5. **`OData-EntityId` header may be an array** — Use `if ($id -is [array]) { $id = $id[0] }` before parsing.
6. **Metadata queries don't support `$filter=startswith(...)`** — `EntityDefinitions` / `Attributes` / `RelationshipDefinitions` reject it with `0x8006088a` *"The 'startswith' function isn't supported for Metadata Entities."* Fetch the collection (optionally `$select` a couple of fields) and filter **client-side** (`Where-Object { $_.LogicalName -like 'prefix_*' }`).
