# Audit Permissions

Audit existing table permissions on a Power Pages code site. Analyze permissions against the site code and Dataverse metadata, then present findings with severity, reasoning, and suggested fixes.

## Contents

- [Workflow](#workflow)
- [Step 1: Verify Prerequisites](#step-1-verify-prerequisites)
- [Step 2: Query Live Configuration](#step-2-query-live-configuration)
- [Step 3: Analyze Site Code](#step-3-analyze-site-code)
- [Step 4: Discover Relationships (Dataverse API)](#step-4-discover-relationships-dataverse-api)
- [Step 5: Run Audit Checks](#step-5-run-audit-checks)
- [Step 6: Present Findings](#step-6-present-findings)
- [Critical Constraints](#critical-constraints)

## Workflow

1. **Verify Prerequisites** — Check that the site project exists and Dataverse is reachable
2. **Query Live Configuration** — Read web roles, table permissions, site settings, and M2M associations directly from Dataverse via Web API
3. **Analyze Site Code** — Search source code for API usage patterns to determine what tables/operations the code actually uses
4. **Discover Relationships** — Query Dataverse for lookup columns and relationships
5. **Run Audit Checks** — Compare live permissions against code usage and best practices (per-table A–K checklist + cross-table validation)
6. **Present Findings** — Summarize results, offer to fix issues

> **Why Dataverse API and not YAML?** The `.powerpages-site` YAML files are unreliable:
> `pac pages upload-code-site` strips `adx_entitypermission_webrole` arrays, leaves
> `mspp_entitylogicalname` NULL, and strips `parentrelationshipname`. YAML files may
> show permissions that don't actually work. Always query Dataverse for the ground truth.

**Important:** Do NOT ask the user questions during analysis. Autonomously gather all data, run checks, and present findings. Only ask the user at the end about fixing issues.

---

## Step 1: Verify Prerequisites

### 1.1 Locate Project

Use `Glob` to find `**/powerpages.config.json` to identify the project root.

If not found, stop and tell the user this doesn't appear to be a Power Pages project.

### 1.2 Get Environment URL and Auth

```powershell
pac env who
```

Extract the `Environment URL` (e.g., `https://org12345.crm.dynamics.com`). Store as `$envUrl`.

```powershell
$token = az account get-access-token --resource "$envUrl" --query accessToken -o tsv
$headers = @{ Authorization = "Bearer $token"; Accept = "application/json"; "OData-Version" = "4.0" }
$base = "$envUrl/api/data/v9.2"
```

If the token cannot be obtained, stop and tell the user to run `az login` first. The audit requires live Dataverse access — YAML files are not reliable.

### 1.3 Get Website Record ID

Query for the Power Pages website record (needed to filter web roles and permissions to this site):

```powershell
$sites = (Invoke-RestMethod -Uri "$base/powerpagesites?`$select=powerpagesiteid,name" -Headers $headers -UseBasicParsing).value
```

If multiple sites exist, match by the site name from `powerpages.config.json`. Store the ID as `$siteId`.

---

## Step 2: Query Live Configuration

> **All data in this step comes from the Dataverse Web API, not YAML files.**

### 2.1 Query Web Roles

```powershell
$roles = (Invoke-RestMethod -Uri "$base/mspp_webroles?`$filter=_mspp_websiteid_value eq '$siteId'&`$select=mspp_webroleid,mspp_name,mspp_anonymoususersrole,mspp_authenticatedusersrole" -Headers $headers -UseBasicParsing).value
$roles | Format-Table mspp_name, mspp_webroleid, mspp_anonymoususersrole, mspp_authenticatedusersrole
```

Build a map of web role IDs to names. Note which role is Anonymous and which is Authenticated.

**If no web roles exist:** Note as a critical finding — permissions require web roles.

### 2.2 Query Table Permissions

```powershell
$perms = (Invoke-RestMethod -Uri "$base/mspp_entitypermissions?`$filter=_mspp_websiteid_value eq '$siteId'&`$select=mspp_entitypermissionid,mspp_entityname,mspp_entitylogicalname,mspp_scope,mspp_read,mspp_create,mspp_write,mspp_delete,mspp_append,mspp_appendto,mspp_contactrelationship,mspp_accountrelationship,_mspp_parententitypermission_value,mspp_parentrelationshipname" -Headers $headers -UseBasicParsing).value
$perms | Format-Table mspp_entityname, mspp_entitylogicalname, mspp_scope, mspp_read, mspp_create, mspp_write, mspp_delete
```

For each permission, also query its M2M web role associations:

```powershell
foreach ($perm in $perms) {
    $assoc = (Invoke-RestMethod -Uri "$base/mspp_entitypermissions($($perm.mspp_entitypermissionid))/mspp_entitypermission_webrole?`$select=mspp_webroleid,mspp_name" -Headers $headers -UseBasicParsing).value
    # Store the role IDs/names with this permission
}
```

> **This is the only reliable way to check web role associations.** YAML files have
> `adx_entitypermission_webrole` arrays stripped by PAC CLI. The M2M intersect query
> above shows the actual associations in Dataverse.

### 2.3 Query Site Settings

```powershell
$settings = (Invoke-RestMethod -Uri "$base/powerpagecomponents?`$filter=powerpagecomponenttype eq 9 and startswith(name,'Webapi/')&`$select=name,content" -Headers $headers -UseBasicParsing).value
$settings | ForEach-Object { [PSCustomObject]@{ Name = $_.name; Value = ($_.content | ConvertFrom-Json).value } } | Format-Table
```

Extract:

- `Webapi/<table>/enabled` settings
- `Webapi/<table>/fields` settings
- Note any tables with enabled=true but no fields setting, or vice versa

### 2.4 Check for Common Dataverse-Level Issues

For each permission, check:

- **`mspp_entitylogicalname` is NULL:** PAC CLI often leaves this blank. If NULL → `critical`: Permission will cause 403 `EntityPermissionReadIsMissing`.
- **M2M web role associations are empty:** If the permission has no web role associations in the M2M intersect → `warning`: Permission has no effect.

---

## Step 3: Analyze Site Code

Search the site source code for:

- Web API calls (`/_api/`)
- Lookup bindings (`@odata.bind`)
- File uploads (`uploadFileColumn`, `uploadFile`, `upload*Photo`, `upload*Image`)
- `$expand` usage (`$expand`, `buildExpandClause`, `ExpandOption`)
- Server logic calls (`/_api/serverlogics/`, `callServerLogic`)

Also check for `.datamodel-manifest.json` in the project root for the authoritative table list.

Build a map of: which tables are referenced in code, which CRUD operations are performed on each, which lookup relationships are used, and which related tables are fetched via `$expand`.

---

## Step 4: Discover Relationships (Dataverse API)

### 4.1 Query Lookup Columns

For each table that has permissions with `create` or `write` enabled, query its lookup columns:

```powershell
$token = az account get-access-token --resource "$envUrl" --query accessToken -o tsv
$headers = @{ Authorization = "Bearer $token"; Accept = "application/json"; "OData-Version" = "4.0" }
$base = "$envUrl/api/data/v9.2"

$lookups = (Invoke-RestMethod -Uri "$base/EntityDefinitions(LogicalName='<table>')/Attributes/Microsoft.Dynamics.CRM.LookupAttributeMetadata?`$select=LogicalName,Targets" -Headers $headers -UseBasicParsing).value
$lookups | ForEach-Object { [PSCustomObject]@{ LogicalName = $_.LogicalName; Targets = $_.Targets } } | Format-Table
```

After querying **all** tables with create or write permissions, build two maps:

1. **Source map** (table → lookup columns): For each queried table, record which lookup columns it has and their targets. Used in Section H2 to check `appendto` on the source table.
2. **Reverse target map** (target table → list of source tables): For each target table found in any lookup's `Targets` array, record which source table(s) reference it. Used in Section H to check `append` on the target table.

### 4.2 Query Relationships

For tables with parent-scope permissions, verify the relationship names:

```powershell
$rels = (Invoke-RestMethod -Uri "$base/EntityDefinitions(LogicalName='<parent_table>')/OneToManyRelationships?`$select=SchemaName,ReferencedEntity,ReferencingEntity,ReferencingAttribute" -Headers $headers -UseBasicParsing).value
$rels | ForEach-Object { [PSCustomObject]@{ SchemaName = $_.SchemaName; ReferencedEntity = $_.ReferencedEntity; ReferencingEntity = $_.ReferencingEntity } } | Format-Table
```

Use `SchemaName` to validate the `parentrelationship` value in parent-scope permissions.

### Error Handling

If lookup/relationship API calls fail (401/403), skip the relationship-dependent checks (H/H2 append/appendto, I parent chain integrity) and note which checks were skipped. Do NOT stop the entire audit — the core permission checks (A–G, J, K) can still run using the data from Step 2.

---

## Step 5: Run Audit Checks

### 5.1 Build Audit Inventory

Build a combined list of all tables to audit from two sources:

1. **Tables referenced in code** (from Step 3) — these may or may not have permissions
2. **Tables with existing permissions** (from Step 2.2) — these may or may not be referenced in code

The union of these two sets is the complete audit scope.

### 5.2 Per-Table Audit Checklist

For each table, run through the following checks **in order**. For every finding, note the **specific evidence** (file path, permission name, code pattern) that supports it. Skip checks that don't apply.

**A. Permission Existence**

Does this table have a table permission?

- If the table is referenced in code but has **no permission** → `critical`: Missing permission for `<table>`. Note which code files reference this table and what operations they perform.
- If a permission exists but the table is **not referenced in code** → `info`: Unused permission for `<table>`.
- If both exist → `pass`, proceed to remaining checks.

**B. Web Role Association**

Does the permission have web role(s) assigned?

- Check `adx_entitypermission_webrole` — if empty or missing → `warning`: Permission `<name>` has no web role association. A permission without a web role has no effect.

**C. Scope Appropriateness**

Is the scope the least-privileged option that fits?

- Search the service code for scope-relevant patterns: contact-scoped filters (`getCurrentContactId`, `_contactid_value`, `contactid`) and account-scoped filters (`_accountid_value`, `parentcustomerid`).
- If Global scope (`756150000`) with `write` or `delete` enabled → `warning`: Global scope with write/delete on `<table>`. Any user with this role can modify/delete any record.
- If Global scope with only `read` → `pass` (acceptable for public reference data).
- If code uses contact-scoped filters but permission uses Global → `warning`: Scope could be narrower for `<table>`.

**D. Read Permission**

- If code reads this table (GET/list/get patterns, `/_api/<entity_set>`) but `read: false` → `critical`: Missing read permission.
- If `read: true` and code reads → `pass`.

**E. Create Permission**

- If code creates records (POST, `create<TableName>`) but `create: false` → `critical`: Missing create permission.
- If `create: true` but no create patterns in code → `info`: Create enabled but not used.

**F. Write Permission**

- If code updates records (PATCH, `update<TableName>`) or uploads files (`uploadFileColumn`, `uploadFile`) but `write: false` → `critical`: Missing write permission.
- If file upload patterns found but `write: false` → `warning`: File upload detected but write is disabled (uploads use PATCH).
- If `write: true` but `read: false` → `warning`: Write enabled without read — users can modify records they cannot see.
- If `write: true` but no write patterns in code → `info`: Write enabled but not used.

**G. Delete Permission**

- If code deletes records (DELETE, `delete<TableName>`) but `delete: false` → `critical`: Missing delete permission.
- If `delete: true` but no delete patterns in code → `info`: Delete enabled but not used.

**H. Append (target table check)**

Does this table need `append: true`? Append is required on the **target** table — the table that other records link TO via lookup columns.

- Check the **reverse target map** from Step 4.1: is this table referenced as a lookup target by any other table that has `create` or `write` permissions?
- Also search the service code for `@odata.bind` references to this table's entity set.
- If this table appears in the reverse target map but `append: false` → `critical`: Missing append on `<table>`. Users will see "You don't have permission to associate or disassociate".
- If `append: true` but this table does NOT appear in the reverse target map → `info`: Append enabled but not needed.

**H2. AppendTo (source table check)**

Does this table need `appendto: true`? AppendTo is required on the **source** table — the table that has lookup columns linking TO other records.

- Check the **source map** from Step 4.1: does this table have lookup columns?
- If this table has lookup columns AND has `create` or `write` enabled, but `appendto: false` → `critical`: Missing appendto on `<table>`.
- If `appendto: true` and justified → `pass`.

**I. Parent Chain Integrity**

If the permission has Parent scope (`756150003`):

- Verify `parententitypermission` references a valid permission ID that exists.
- Verify `parentrelationship` is a valid Dataverse relationship (using Step 4.2 results).
- If broken → `critical`: Broken parent chain for `<permission>`.

**J. $expand Related Table Coverage**

Is this table fetched via `$expand` on another table's query?

- Check the `$expand` analysis from Step 3.
- If this table is expanded from another table but has no table permission with `read: true` for the same web role → `critical`: Missing read permission for expanded table `<table>`. Power Pages enforces table permissions on every entity in the query.

**K. Site Settings Consistency**

- Check that `Webapi/<table>/enabled` is `true` if the table has any permissions.
- Check that `Webapi/<table>/fields` lists the specific columns needed (not `*`).
- If enabled but no fields setting → `warning`: Web API enabled without fields restriction.
- If fields setting exists but enabled is missing → `critical`: Fields configured but Web API not enabled.

### 5.3 Cross-Table Validation

After all per-table audits are complete, run these cross-table checks:

1. **Append/AppendTo consistency:** Using the source map and reverse target map from Step 4.1, verify: (a) every source table (with lookups and create/write) has `appendto: true`, (b) every target table in the reverse map has `append: true`.
2. **$expand coverage:** For every `$expand` usage, verify the expanded table has `read: true`.
3. **Parent chain completeness:** For every Parent scope permission, verify the parent permission exists and is valid.
4. **Web role consistency:** If two related tables (e.g., parent and child) are accessed by the same feature, verify they share the same web role assignment.
5. **Server logic table permissions:** For tables accessed via server logic (`/_api/serverlogics/`), verify that table permissions have the necessary CRUD flags enabled — server logic respects table permissions (`mspp_write`, `mspp_create`, etc.).

---

## Step 6: Present Findings

### 6.1 Summarize Results

Present findings grouped by severity:

1. **Critical findings count** — these need immediate attention (will cause 403 errors or data access failures)
2. **Warning findings count** — should be addressed (security or configuration concerns)
3. **Info findings count** — informational (unused permissions, minor optimizations)
4. **Pass count** — checks that passed

### 6.2 Detailed Findings Table

For each finding, present:

| Severity | Table | Finding | Evidence | Fix |
|----------|-------|---------|----------|-----|
| Critical | `cr4fc_product` | Missing read permission | Referenced in `productService.ts` with GET to `/_api/cr4fc_products` | Create permission with Global scope, read-only |
| Warning | `cr4fc_order` | Global scope with write/delete | Permission allows write+delete on all records | Narrow to Contact scope |

### 6.3 Current Permissions Inventory

Present the current state of all table permissions:

| Table | Scope | Roles | R | C | W | D | Append | AppendTo |
|-------|-------|-------|---|---|---|---|--------|----------|
| `cr4fc_product` | Global | Anonymous, Authenticated | Y | N | N | N | Y | N |

### 6.4 Offer Fixes

Ask the user: "Would you like me to fix any of these issues?"

If the user wants fixes applied:

- **For 403 / Web API access issues** (missing table permissions, missing CRUD flags, incorrect scope, missing append/appendto, missing `$expand` read coverage): Use the Web API Permissions Architect agent (`resources/agent-webapi-permissions.md`) to create or update the permissions. Pass a prompt that includes the specific tables, required CRUD flags, scope recommendations, and relationship details from the audit findings.
- **For non-permission issues** (unused permissions, scope narrowing, informational findings): Explain what manual changes are needed.

---

## Critical Constraints

- **Always query Dataverse, never trust YAML.** The `.powerpages-site` YAML files are unreliable — PAC CLI strips web role associations, leaves `mspp_entitylogicalname` NULL, and strips `parentrelationshipname`. All permission data must come from the Dataverse Web API.
- **Dataverse access is required.** This audit cannot run without a live connection to Dataverse. If `pac env who` or `az account get-access-token` fail, stop and tell the user to authenticate first.
- **Read-only analysis**: This skill only reads existing configuration and code. It does NOT modify any files unless the user explicitly asks to fix issues.
- **No questions during analysis**: Autonomously gather all data, run checks, and present findings. Only ask the user at the end about fixing issues.
- **Graceful degradation**: If Dataverse API calls fail, skip API-dependent checks (H/H2 append/appendto validation, I parent chain integrity) and note in the findings which checks were skipped.
- **Server logic awareness**: Tables accessed via server logic still need table permissions. Include server logic call patterns in the code analysis.
- **Security**: Never log or display auth tokens.
