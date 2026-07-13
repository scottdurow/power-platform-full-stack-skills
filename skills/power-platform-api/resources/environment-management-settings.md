# Environment Management Settings

The **Environment Management Settings** endpoint reads and writes environment-level
management settings — the toggles that are **not** Dataverse `organization` settings
and have no `pac` command. The canonical example this repo cares about is enabling
**Power Apps code apps** (`powerApps_AllowCodeApps`).

Official reference:
[Tutorial: Create, update, and list Environment Management Settings](https://learn.microsoft.com/en-us/power-platform/admin/programmability-tutorial-environmentmanagement-settings)
· [REST API reference](https://learn.microsoft.com/en-us/rest/api/power-platform/environmentmanagement/environment-management-settings).

**Prerequisite:** a bearer token for `https://api.powerplatform.com/.default` carrying
**both** delegated scopes — `EnvironmentManagement.Settings.ReadWrite` (for the POST/PATCH
write) **and** `EnvironmentManagement.Settings.Read` (for the GET read-back verify; the
write scope alone returns **403** on the read) — see [`authentication.md`](authentication.md).

## Endpoint

```text
https://api.powerplatform.com/environmentmanagement/environments/{environmentId}/settings?api-version=2022-03-01-preview
```

| Verb | Purpose |
|---|---|
| `GET`   | List/read setting values (filter with `&$select=<name1>,<name2>`) |
| `POST`  | **Create** setting values the first time the environment has no settings record |
| `PATCH` | **Update** existing setting values |

The body is a flat JSON object of `settingName: value` pairs. Idempotent pattern:
`GET` to read current values → if missing or different, `PATCH` (fall back to `POST`
if the environment has no settings record yet) → `GET` again to **verify**.

`2022-03-01-preview` is the version the official tutorial uses; `2024-10-01` also
works on current tenants.

**Response shape (important).** A `GET` does **not** return a flat object. The values
come wrapped in an `objectResult` array, keyed by the environment id:

```json
{ "objectResult": [ { "Id": "<environmentId>", "PowerApps_AllowCodeApps": true } ] }
```

Read the value from `objectResult[0]`, **not** the root. And note the response key is
**PascalCased** (`PowerApps_AllowCodeApps`) even though you write it camelCased
(`powerApps_AllowCodeApps`), so match it **case-insensitively** when you verify.

## Recipe — enable Power Apps code apps

`powerApps_AllowCodeApps` is the exact value the admin-center **Settings → Product →
Features → "Power Apps code apps"** toggle writes. Setting it via the API is the
supported, scriptable way to enable code apps — **no manual admin-center click**.

```powershell
$environmentId = '<environment-id>'
$headers       = @{ Authorization = "Bearer $token" }   # see authentication.md

# 1. Write it (PATCH updates; POST creates the record the first time)
$body = @{ powerApps_AllowCodeApps = $true } | ConvertTo-Json
Invoke-RestMethod -Method Patch `
  -Uri "https://api.powerplatform.com/environmentmanagement/environments/$environmentId/settings?api-version=2022-03-01-preview" `
  -Headers $headers -ContentType 'application/json' -Body $body

# 2. Read it back to VERIFY (never trust the write's 200 alone). The GET wraps values
#    in objectResult[], and the response key is PascalCased — read objectResult[0].
$read = Invoke-RestMethod -Method Get `
  -Uri "https://api.powerplatform.com/environmentmanagement/environments/$environmentId/settings?api-version=2022-03-01-preview&`$select=powerApps_AllowCodeApps" `
  -Headers $headers
if (-not $read.objectResult[0].PowerApps_AllowCodeApps) { throw 'code apps not enabled — check token scopes (Settings.Read + .ReadWrite) / RBAC role' }
```

> Prefer the reusable helper
> [`../scripts/Set-EnvironmentManagementSetting.ps1`](../scripts/Set-EnvironmentManagementSetting.ps1),
> which does the create-then-update and the read-back verify for you.

**End-to-end verify (functional):** after enabling, `pac code list --environment <id>`
succeeds with no HTTP 403, and `pac code push` no longer fails with *"The environment
does not allow this operation for this Code app."*

## Known setting keys

| Setting name | Meaning | Notes |
|---|---|---|
| `powerApps_AllowCodeApps` | Enable Power Apps code apps in the environment | boolean; the code-apps gate |
| `EnableIpBasedStorageAccessSignatureRule` | Storage SAS IP restriction | boolean (from the official tutorial) |
| `LoggingEnabledForIpBasedStorageAccessSignature` | Log SAS calls | boolean (from the official tutorial) |

Discover others with a `GET` (omit `$select` to return the full settings object for the
environment).

## Fallbacks (if no app registration exists)

Enabling code apps by API is strongly preferred. If a purpose-built app registration is
genuinely unavailable, the same value can be reached without one:

- **Environment group rule** — "Power Apps code apps" is environment group rule #22.
  Configure the rule once, then add environments to the group with `pac admin
  add-group` (pac is pre-authorized for Groups) so they inherit code-apps-enabled at
  scale.
- **Power Platform for Admins V2 connector** — the *Create environment management
  settings* action in a Power Automate flow, using a user OAuth connection, reaches the
  same endpoint through Microsoft's pre-registered connector app.
- **Admin-center UI** (one-off, last resort) — Settings → Product → Features → "Power
  Apps code apps" → On → Save.
