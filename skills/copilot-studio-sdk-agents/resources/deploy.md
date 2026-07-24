# Deploy — Pushing a Skill Body to the Dataverse `skill` Table

The new designer has **no YAML upload-back** — you can only *download* `agent.yaml`. To script skill edits,
PATCH the Dataverse `skill` row's `body` column directly via the Web API. This is the `push-skill.ps1`
pattern.

> This is the Web API (OData) surface used for **authoring/deployment** — distinct from the Dataverse **MCP
> server** tools an agent uses at runtime. For token/auth basics see the full-stack `dataverse-prerequisites`
> skill.

## What lives where

- The Dataverse `skill` table stores `name` and `description` in **their own columns**; the markdown **body**
  (everything after the frontmatter) goes in the `body` column.
- Therefore **strip the YAML frontmatter before pushing** — don't duplicate name/description inside `body`.

## The push, step by step

```powershell
# 0. Auth (once). Azure CLI token scoped to the environment.
az login   # or: az login --tenant <tenant-id>

$EnvUrl = 'https://<org>.crm.dynamics.com/'
$tok = az account get-access-token --resource $EnvUrl.TrimEnd('/') --query accessToken -o tsv
$h = @{ Authorization="Bearer $tok"; 'OData-MaxVersion'='4.0'; 'OData-Version'='4.0'; Accept='application/json' }
$api = "$($EnvUrl.TrimEnd('/'))/api/data/v9.2"

# 1. Resolve the skill row id by name (name column).
$name = 'application-intake'
$look = Invoke-RestMethod -Headers $h -Uri "$api/skills?`$select=skillid,name,modifiedon&`$filter=name eq '$name'"
$skillId = ($look.value | Sort-Object modifiedon -Descending | Select-Object -First 1).skillid

# 2. Read local file, strip frontmatter.
$body = Get-Content -Raw '..\skills\application-intake.skill.md'
$fm = "(?s)^---\r?\n.*?\r?\n---\r?\n\r?\n?"
if ($body -match $fm) { $body = [regex]::Replace($body, $fm, '') }

# 3. PATCH the body column. If-Match:* + Prefer:return=representation to verify.
$ph = $h.Clone(); $ph['Content-Type']='application/json'; $ph['If-Match']='*'; $ph['Prefer']='return=representation'
$payload = @{ body = $body } | ConvertTo-Json -Depth 4 -Compress
$after = Invoke-RestMethod -Method Patch -Headers $ph -Uri "$api/skills($skillId)" -Body $payload

# 4. Verify: $after.body.Length should equal the local $body.Length.
```

## Gotchas

- **Escape single quotes** in the `$filter` name value (`name.Replace("'","''")`).
- **Multiple rows** with the same `name` can exist — take the most-recently-`modifiedon` one.
- **Diff before writing**: if `$before.body -eq $body`, skip the PATCH (no-op).
- **The table is `skills` in the OData path** (`/api/data/v9.2/skills`) even though the logical table is
  `skill`.
- **VS Code autosave OFF gotcha**: `replace_string_in_file` updates the editor buffer but may not hit disk, so
  the pushed body can be stale. Ensure the file is saved (Ctrl+S) or write via a tool that always hits disk
  before running the push.

## Companion scripts

- `push-skill.ps1` — the full script (id lookup, frontmatter strip, snapshot diff, PATCH, verify).
- `sync-skill-bodies.ps1` — batch-push several skills; `sync-hiring-resources.ps1` — sync skills + workflow
  bodies + knowledge together. Keep the local `.skill.md` files the source of truth and push after each edit.
