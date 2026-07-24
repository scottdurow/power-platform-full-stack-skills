# Power Pages EDM v2 — Table Permissions & Site Settings via API

## Golden Rule

**Always create table permissions and site settings via the Dataverse Web API directly.
Do NOT rely on YAML files + `pac pages upload-code-site`.**

## Why YAML Doesn't Work for Permissions

1. `pac pages upload-code-site` STRIPS `adx_entitypermission_webrole` arrays — web role associations silently dropped
2. `pac pages upload-code-site` leaves `mspp_entitylogicalname` NULL on `mspp_entitypermissions` — causes 403 `EntityPermissionReadIsMissing`
3. `pac pages upload-code-site` STRIPS `parentrelationshipname` — parent-scoped permissions break
4. You end up patching everything via API anyway, making the YAML files useless

**Use the YAML-based architect (`agent-webapi-permissions.md`) for planning and discovery
(Steps 1–5), but create the actual permissions via the API scripts below.**

---

## Step 1: Create Site Settings (powerpagecomponent type 9)

For each table needing Web API access, create TWO site settings:

```powershell
# Enabled setting
$body = @{
    powerpagecomponenttype = 9
    name = "Webapi/$tableName/enabled"
    content = (@{ value = "true"; websiteid = $siteId } | ConvertTo-Json -Compress)
    "powerpagesiteid@odata.bind" = "/powerpagesites($siteId)"
} | ConvertTo-Json
Invoke-RestMethod -Uri "$base/powerpagecomponents" -Method Post -Headers $headers -Body $body -ContentType "application/json"

# Fields setting — NEVER use *, list explicit columns
# Include PascalCase navigation property names for @odata.bind
$body = @{
    powerpagecomponenttype = 9
    name = "Webapi/$tableName/fields"
    content = (@{ value = $fieldsCsv; websiteid = $siteId } | ConvertTo-Json -Compress)
    "powerpagesiteid@odata.bind" = "/powerpagesites($siteId)"
} | ConvertTo-Json
Invoke-RestMethod -Uri "$base/powerpagecomponents" -Method Post -Headers $headers -Body $body -ContentType "application/json"
```

## Step 2: Create Table Permissions (powerpagecomponent type 18)

Include `adx_entitypermission_webrole` array with web role GUIDs:

```powershell
$content = @{
    entityname = $tableName
    scope = 756150000          # 756150000=Global, 756150001=Contact, 756150003=Parent
    read = $true
    create = $false
    write = $false
    delete = $false
    append = $false
    appendto = $false
    websiteid = $siteId
    adx_entitypermission_webrole = @($anonRoleId, $authRoleId)
} | ConvertTo-Json -Compress

$body = @{
    powerpagecomponenttype = 18
    name = $tableName
    content = $content
    "powerpagesiteid@odata.bind" = "/powerpagesites($siteId)"
} | ConvertTo-Json
Invoke-RestMethod -Uri "$base/powerpagecomponents" -Method Post -Headers $headers -Body $body -ContentType "application/json"
```

## Step 3: Fix mspp_entitylogicalname (CRITICAL)

> **Enhanced-model / SPA code sites: the `powerpagecomponent` is the source of truth; `mspp_*`
> is a READ-ONLY projection.** On a code site (`dataModel: Enhanced`) you cannot `PATCH`
> `mspp_entitypermission` directly — it fails `0x80040224` *"The given key was not present in the
> dictionary."* Instead, put `entitylogicalname` **and** `adx_entitypermission_webrole` (the role
> GUID array) **inside the type-18 `powerpagecomponent.content`** and let the projection follow
> (it lags a few seconds). So on Enhanced sites, do Step 3 by editing the **component content**
> (add `entitylogicalname`), and Step 4's web-role links by `POST`ing the M2M `$ref` — but treat the
> component content, not the `mspp_` row, as authoritative. The `mspp_`-write recipe below applies to
> legacy/`adx_`-model sites.

After creating powerpagecomponents, the corresponding `mspp_entitypermissions` records are
auto-created BUT `mspp_entitylogicalname` is left NULL. Patch it:

```powershell
$perms = (Invoke-RestMethod -Uri "$base/mspp_entitypermissions?`$select=mspp_entitypermissionid,mspp_entityname,mspp_entitylogicalname&`$filter=mspp_entitylogicalname eq null" -Headers $headers).value
foreach ($p in $perms) {
    $body = @{ mspp_entitylogicalname = $p.mspp_entityname } | ConvertTo-Json
    Invoke-RestMethod -Uri "$base/mspp_entitypermissions($($p.mspp_entitypermissionid))" -Method Patch -Headers $headers -Body $body -ContentType "application/json"
}
```

## Step 4: Create M2M Intersect Records

Even though `adx_entitypermission_webrole` is in the content, you ALSO need the actual
M2M intersect records in `mspp_entitypermission_webrole`:

```powershell
$body = @{ "@odata.id" = "$base/mspp_webroles($roleId)" } | ConvertTo-Json
$uri = "$base/mspp_entitypermissions($permId)/mspp_entitypermission_webrole/`$ref"
Invoke-RestMethod -Uri $uri -Method Post -Headers $headers -Body $body -ContentType "application/json"
```

## Step 5: Post-Deploy Re-Patch

`pac pages upload-code-site` strips `adx_entitypermission_webrole` and `parentrelationshipname`
from `powerpagecomponent.content` on every deploy. **Re-run Steps 3 and 4 after every deploy.**

Write a script that does this automatically and run it as part of the deploy pipeline.

---

## Scope Values

| Value | Name | Use Case |
|---|---|---|
| 756150000 | Global | Public read-only reference data (use sparingly) |
| 756150001 | Contact | User's own records (most common) |
| 756150002 | Account | Org-level shared records |
| 756150003 | Parent | Child table inheriting from parent permission |
| 756150004 | Self | Contact record itself |

## Web Role Discovery

Query — don't hardcode GUIDs (they're per-site):

```powershell
$roles = (Invoke-RestMethod -Uri "$base/mspp_webroles?`$filter=_mspp_websiteid_value eq '$siteId'&`$select=mspp_webroleid,mspp_name" -Headers $headers).value
```

## Typical Permission Patterns

| Pattern | Scope | CRUD | Roles | Example |
|---|---|---|---|---|
| Public read-only | Global | read | Anonymous + Authenticated | Job postings, categories |
| User-owned records | Contact | create+read+write | Authenticated | Applications, profiles |
| Contact table access | Contact | read+write+append+appendto | Authenticated | Needed for @odata.bind lookups |
| Child records | Parent | create+read | Authenticated | Order items under orders |

## Cache Invalidation

Power Pages cache takes 15–60 seconds after permission changes. Force-touch to speed it up:

```powershell
$body = @{ mspp_entityname = $p.mspp_entityname } | ConvertTo-Json
Invoke-RestMethod -Uri "$base/mspp_entitypermissions($permId)" -Method Patch -Headers $headers -Body $body -ContentType "application/json"
```

### When the force-touch is NOT enough — the security cache needs a site RESTART

**When this applies:** you changed the **scope** (e.g. Global → Contact) or the **web-role links** of a permission the site has *already served*, and the runtime keeps enforcing the OLD config well past 60 seconds.

The 15–60s propagation above covers newly-*added* permissions. Changes to an existing, already-cached permission are far more stubborn. None of these reliably clear the security cache: the force-touch PATCH above, `pac pages upload-code-site`, a design-studio save, Admin Center **“Purge Cache”** (that clears the *content* cache — pages/web files — NOT the security cache), or waiting 20–40 minutes.

The only reliable clear is a **full site restart** (app-pool recycle):

```powershell
# Token resource: https://api.powerplatform.com/  — provisionedSiteId is the Power Platform website id (not the Dataverse site id)
Invoke-RestMethod -Method Post -Headers $ppHeaders `
  -Uri "https://api.powerplatform.com/powerpages/environments/$envId/websites/$provisionedSiteId/restart?api-version=2022-03-01-preview"
```

The site is genuinely **unavailable for ~3 minutes** (navigation times out — that's the signal it's really recycling), then reads all config fresh from Dataverse.

> ⚠️ **A restart signs you out — re-authenticate before verifying.** After a restart you are **anonymous**. If you test immediately you'll see the *Anonymous* web role's permissions, which can look identical to “the change didn't take” (especially if Anonymous still holds a Global permission). Always re-sign-in through the portal (`/SignIn` → Microsoft Entra ID) **before** concluding whether a scope/role change worked.

## Debugging

| Error | Cause | Fix |
|---|---|---|
| 404 | Table not exposed | Missing `Webapi/<table>/enabled` site setting |
| 403 `EntityPermissionReadIsMissing` | `mspp_entitylogicalname` is NULL or web role not associated | Run Steps 3 + 4 |
| 403 `90040120` | No read permission | Missing table permission or web role association |

Enable `Webapi/error/innererror` site setting temporarily for detailed errors.
**Always remove after debugging — never leave in production.**

## Validation via Browser Automation

After creating permissions, use the `browser-automation` skill to verify API access works:

1. Navigate to the deployed site
2. Authenticate (if testing authenticated-only tables)
3. Call `/_api/<entity_set_name>?$top=1` from the browser console
4. Verify 200 response with correct data shape
5. If 403, re-run Steps 3 + 4 and retry

This catches silent failures where permissions exist in Dataverse but the Power Pages
cache hasn't picked them up, or where web role associations were stripped by a deploy.
