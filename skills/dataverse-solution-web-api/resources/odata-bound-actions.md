# OData Bound Actions on Dataverse Web API

Bound actions are OData verbs invoked **on a specific entity record** (or entity set). They're the primary mechanism behind `PublishXml`, `ValidateApp`, `Train`, `PublishAIConfiguration`, `RetrieveDuplicates`, `WinOpportunity`, and many other server-side operations. Once you know the pattern, all of them follow the same shape.

## Contents

- [URL shape](#url-shape)
- [Discovering bound actions via `$metadata`](#discovering-bound-actions-via-metadata)
- [The standard call pattern (PowerShell)](#the-standard-call-pattern-powershell)
- [Async / "InProgress" actions and polling](#async--inprogress-actions-and-polling)
- [Common gotchas](#common-gotchas)
- [Cross-references](#cross-references)

---

## URL shape

```
POST /api/data/v9.2/{entitySet}({recordId})/Microsoft.Dynamics.CRM.{ActionName}
Content-Type: application/json
{ "<param1>": <value>, "<param2>": <value> }
```

- `{entitySet}` is the **plural** OData set name (e.g. `msdyn_aiconfigurations`, `accounts`, `appmodules`)
- `{recordId}` is the record GUID — the action is "bound" to this record
- `Microsoft.Dynamics.CRM.{ActionName}` is the fully-qualified action — the namespace is mandatory
- The body contains all non-bound parameters (the bound `entity` parameter is filled in automatically from the URL)

**Unbound action variant** (no record context, called against the root):

```
POST /api/data/v9.2/{ActionName}
Content-Type: application/json
{ "<param>": <value> }
```

`PublishXml`, `PublishAllXml`, `WhoAmI` are unbound. `Train`, `PublishAIConfiguration`, `RetrieveDuplicates` are bound.

---

## Discovering bound actions via `$metadata`

The authoritative source for available actions on a given entity is the EDM `$metadata` XML — **not** `EntityDefinitions/Attributes` and **not** `ManyToOneRelationships` metadata. The XML lists every action, its bound entity, and the full parameter signature including types and optionality.

```powershell
$tok = (az account get-access-token --resource $envUrl --query accessToken -o tsv).Trim()
$h   = @{ Authorization = "Bearer $tok"; 'OData-MaxVersion'='4.0'; 'OData-Version'='4.0'; Accept='application/xml' }
$xml = Invoke-RestMethod -Uri "$envUrl/api/data/v9.2/`$metadata" -Headers $h
$xml.Save('tmp\edm_metadata.xml')   # ~30 MB; parse once, cache locally
```

Find every action bound to a given entity type (example: `msdyn_aiconfiguration`):

```powershell
[xml]$x = Get-Content tmp\edm_metadata.xml
$ns = New-Object Xml.XmlNamespaceManager $x.NameTable
$ns.AddNamespace('e','http://docs.oasis-open.org/odata/ns/edm')

$x.SelectNodes(
  "//e:Action[e:Parameter[1][@Name='entity' and contains(@Type,'msdyn_aiconfiguration')]]",
  $ns
) | ForEach-Object {
  [pscustomobject]@{
    Action = $_.Name
    Params = ($_.Parameter | Where-Object Name -ne 'entity' |
              ForEach-Object { "$($_.Name):$($_.Type)$(if ($_.Nullable -eq 'false') { '!' })" }) -join ', '
  }
}
```

Output (excerpt):

```text
Action                    Params
------                    ------
Train                     version:Edm.String!, source:Edm.String
PublishAIConfiguration    version:Edm.String!, source:Edm.String
UnpublishAIConfiguration  version:Edm.String!
QuickTest                 version:Edm.String!, request:Edm.String, requestv2:Edm.crmbaseentity, source:Edm.String
CancelTraining            version:Edm.String!
ScheduleTraining          version:Edm.String!, scheduledTime:Edm.DateTimeOffset!
```

**Why XML and not the JSON metadata endpoints**: polymorphic and AI-Builder-style nav properties are missing or incomplete in `EntityDefinitions`. The EDM XML is the same source the Web API itself uses, so it's always definitive.

---

## The standard call pattern (PowerShell)

Use this template for any bound action. Replace `{entitySet}`, `{recordId}`, `{ActionName}`, and the body.

```powershell
$envUrl = 'https://<org>.crm.dynamics.com'
$tok    = (az account get-access-token --resource $envUrl --query accessToken -o tsv).Trim()
$h = @{
  Authorization      = "Bearer $tok"
  'OData-MaxVersion' = '4.0'
  'OData-Version'    = '4.0'
  'Content-Type'     = 'application/json; charset=utf-8'
  'Prefer'           = 'return=representation'   # most actions ignore this; harmless to set
}

$url  = "$envUrl/api/data/v9.2/{entitySet}({recordId})/Microsoft.Dynamics.CRM.{ActionName}"
$body = @{ version = '1.0.0' } | ConvertTo-Json -Compress

try {
  $resp = Invoke-WebRequest -Uri $url -Method POST -Headers $h -Body $body
  Write-Host "Status: $($resp.StatusCode)"
  $resp.Content
}
catch {
  # Real error message is in ErrorDetails on PS7; the InnerException stream is empty.
  Write-Host "FAILED: $($_.ErrorDetails.Message)"
  throw
}
```

**Examples:**

| Action | URL | Body |
|---|---|---|
| `PublishXml` (unbound) | `POST /PublishXml` | `{"ParameterXml":"<importexportxml>..."}` |
| `ValidateApp` (bound) | `POST /appmodules({id})/Microsoft.Dynamics.CRM.ValidateApp` | `{}` |
| `Train` (bound) | `POST /msdyn_aiconfigurations({id})/Microsoft.Dynamics.CRM.Train` | `{"version":"1.0.0"}` |
| `PublishAIConfiguration` | `POST /msdyn_aiconfigurations({id})/Microsoft.Dynamics.CRM.PublishAIConfiguration` | `{"version":"1.0.0"}` |
| `WinOpportunity` | `POST /WinOpportunity` (unbound) | `{"OpportunityClose": {...}, "Status": 3}` |

---

## Async / "InProgress" actions and polling

Some actions return immediately with `{"operationStatus":"InProgress"}` and complete in the background (typically 2–10 s). Poll a relevant column on the bound record until it reflects completion.

```powershell
# Example: poll until the run-config has been promoted to "active" on the parent model
for ($i = 1; $i -le 30; $i++) {
  $row = Invoke-RestMethod `
    -Uri "$envUrl/api/data/v9.2/msdyn_aimodels($modelId)?`$select=_msdyn_activerunconfigurationid_value" `
    -Headers $h
  if ($row._msdyn_activerunconfigurationid_value -eq $expectedRunCfgId) { break }
  Start-Sleep -Seconds 1
}
```

Decide the **poll target** based on the action's effect, not the action name:

- `Train` → `statecode`/`statuscode` on the training record (waits to flip to 2/6)
- `PublishAIConfiguration` → `_msdyn_activerunconfigurationid_value` on the parent aimodel (side effect)
- `PublishXml` / `PublishAllXml` → no poll needed; returns synchronously
- Async solution import → poll `asyncoperations(id).statecode`/`statuscode`

---

## Common gotchas

| Gotcha | Cause | Fix |
|---|---|---|
| `BadRequest: <param> parameter missing` despite sending the parameter | Used wrong action namespace, or sent `Edm.Guid` value where `Edm.String` expected (e.g. `version`) | Re-check EDM XML signature; quote GUIDs/versions as strings |
| `0x80060888 "Use Navigation properties instead"` when PATCHing a lookup | The lookup is **polymorphic** — has no nav prop, can't be PATCHed | Find the corresponding bound action (e.g. `Assign`, `PublishAIConfiguration`) that sets it as a side effect |
| Action exists in docs but returns 404 | Solution providing the action isn't installed in this env | `GET /webapiapps?$filter=name eq '<name>'`; install missing managed solution |
| `Invalid state/status` precondition error | Bound record is in wrong lifecycle state (e.g. `PublishAIConfiguration` on a Draft training record) | Chain prerequisite action first (`Train` → `PublishAIConfiguration`) |
| Inline `pwsh -Command "$x = ..."` drops `$` characters in some terminals | VS Code terminal "simplification" | Always write a `.ps1` file and invoke via `pwsh -NoProfile -File path\to\script.ps1` |
| `$_.Exception.Response.GetResponseStream()` returns nothing on PS7 | PS7 buffers the body into `ErrorDetails` | Use `$_.ErrorDetails.Message` |
| `$metadata` request returns JSON instead of XML | Default Accept header negotiates JSON | Send `Accept: application/xml` |

---

## Cross-references

- **PublishXml** and **PublishAllXml** (the most common publishing actions): `ops-publishing.md`
- **ValidateApp** (validate app module after composition): `ui-app-modules.md`
- **Custom APIs you define yourself** (registering new bound or unbound actions): `logic-custom-api-plugins.md`
- **MCP App custom tool authoring** (runtime records, not schema — uses bound actions `Train` + `PublishAIConfiguration` on `msdyn_aiconfiguration`): see [`power-apps-declarative-agent/resources/web-api-authoring.md`](../../power-apps-declarative-agent/resources/web-api-authoring.md). That doc is the canonical recipe for end-to-end programmatic authoring of MCP App tools, prompts, and widgets via Web API.
