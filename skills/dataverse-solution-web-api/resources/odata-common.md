# OData Common Patterns

Shared reference for all skills that interact with the Dataverse OData Web API (v9.2). Covers authentication, token management, error handling, and retry logic.

---

## Authentication Header

All requests require the following headers:

```json
{
  "Authorization": "Bearer <token>",
  "Content-Type": "application/json",
  "Accept": "application/json",
  "OData-MaxVersion": "4.0",
  "OData-Version": "4.0"
}
```

PowerShell helper:

```powershell
$token = az account get-access-token --resource "$envUrl" --query accessToken -o tsv
$headers = @{
  Authorization  = "Bearer $token"
  "Content-Type" = "application/json"
  Accept         = "application/json"
}
```

### Token Refresh

Azure CLI tokens expire after ~60 minutes. Refresh before each major step or every 20 records:

```powershell
$token = az account get-access-token --resource "$envUrl" --query accessToken -o tsv
$headers["Authorization"] = "Bearer $token"
```

---

## Error Handling

### Common HTTP Status Codes

| Code | Meaning | Action |
|------|---------|--------|
| 200/204 | Success | Proceed |
| 400 | Bad request (malformed JSON, invalid field) | Fix the JSON body and retry |
| 401 | Unauthorized (token expired) | Refresh token and retry |
| 403 | Forbidden (insufficient privileges) | Inform user about permissions |
| 404 | Entity not found | Table/column/entity set doesn't exist — verify name and retry |
| 409 | Conflict (duplicate) | Table/column/record already exists — skip |
| 429 | Too many requests (throttled) | Wait 5 seconds, then retry |
| 500/502/503 | Server error | Wait 5 seconds, retry once, then report failure |

### Error Response Format

Dataverse OData errors follow this structure:

```json
{
  "error": {
    "code": "0x80060888",
    "message": "Entity 'cr123_project' already exists."
  }
}
```

Parse `error.message` for user-friendly reporting. Common error codes:

| Code | Meaning |
|------|---------|
| `0x80048408` | Privilege check failed |
| `0x80060888` | Entity already exists |
| `0x80044153` | Attribute already exists |
| `0x8004431A` | Relationship already exists |
| `0x80040237` | Record with matching key values already exists |

### Retry Pattern

For transient errors (401, 429, 5xx):

```powershell
$maxRetries = 2
for ($i = 0; $i -le $maxRetries; $i++) {
    try {
        $result = Invoke-RestMethod -Method Post -Uri $uri -Headers $headers -Body $body -ContentType "application/json"
        break
    } catch {
        $statusCode = $_.Exception.Response.StatusCode.value__
        if ($statusCode -eq 401) {
            # Refresh token and retry
            $token = az account get-access-token --resource "$envUrl" --query accessToken -o tsv
            $headers["Authorization"] = "Bearer $token"
        } elseif ($statusCode -in @(429, 500, 502, 503)) {
            Start-Sleep -Seconds 5
        } else {
            throw
        }
    }
}
```

### PowerShell Error Details — Cross-Version Compatible

> **⚠️ Do NOT use `$_.Exception.Response.GetResponseStream()` for error messages.**
> PowerShell 7 uses `HttpResponseMessage` (System.Net.Http) not `WebResponse` (System.Net),
> so `GetResponseStream()` does not exist and throws `Method invocation failed`.

Use `$_.ErrorDetails.Message` instead — it works in both PowerShell 5 and 7:

```powershell
try {
    $result = Invoke-RestMethod -Method Post -Uri $uri -Headers $headers -Body $body
} catch {
    $statusCode = $_.Exception.Response.StatusCode.value__
    $errorMsg = $_.ErrorDetails.Message  # Works in PS5 and PS7
    Write-Host "HTTP $statusCode — $errorMsg"
    throw
}
```

---

## Field Name Casing Rules (Critical)

Dataverse uses two different naming conventions. Getting this wrong causes 400 errors.

| Property Type | Convention | Example | Used In |
|---|---|---|---|
| **Structural** (columns) | Logical name (always lowercase) | `new_name`, `new_priority` | `$select`, `$filter`, `$orderby`, record payload keys |
| **Navigation** (lookups) | Navigation Property Name (case-sensitive, matches `$metadata`) | `new_AccountId`, `new_DepartmentId` | `$expand`, `@odata.bind` annotation keys |

### Quick Reference: @odata.bind Casing

| Lookup Field | Correct `@odata.bind` Key | WRONG |
|---|---|---|
| `new_AccountId` (custom) | `new_AccountId@odata.bind` | ~~`new_accountid@odata.bind`~~ |
| `customerid` (system polymorphic) | `customerid_account@odata.bind` | ~~`customerid@odata.bind`~~ |
| `parentcustomerid` (system) | `parentcustomerid_account@odata.bind` | ~~`_parentcustomerid_value@odata.bind`~~ |
| `ownerid` (system) | `ownerid@odata.bind` | ~~`_ownerid_value@odata.bind`~~ |

### How to Find the Navigation Property Name

1. **Query relationship metadata:**

   ```
   GET /api/data/v9.2/EntityDefinitions(LogicalName='<entity>')/ManyToOneRelationships?$select=ReferencingEntityNavigationPropertyName,ReferencedEntity
   ```

2. **Rule of thumb for custom lookups:** Navigation property name matches the lookup field's SchemaName (e.g., `new_AccountId`). Always verify against `$metadata` if unsure.

### $select with Lookup Columns

When using `$select` to include a lookup column in query results, use the `_<logicalname>_value` format:

```powershell
# Correct — lookup value in $select uses underscore-wrapped lowercase format
$results = Invoke-RestMethod -Uri "$envUrl/api/data/v9.2/opportunities?`$select=name,estimatedvalue,_parentaccountid_value&`$top=10" -Headers $headers

foreach ($r in $results.value) {
    $accountId = $r._parentaccountid_value
    $accountName = $r.'_parentaccountid_value@OData.Community.Display.V1.FormattedValue'
}
```

To get the full related record instead, use `$expand` with the navigation property name:

```powershell
$results = Invoke-RestMethod -Uri "$envUrl/api/data/v9.2/opportunities?`$select=name,estimatedvalue&`$expand=parentaccountid(`$select=name)&`$top=10" -Headers $headers
```

> **System table** navigation properties (e.g., `parentaccountid`, `ownerid`) are lowercase. **Custom lookup** navigation properties are case-sensitive and must match `$metadata` (e.g., `new_AccountId`).
