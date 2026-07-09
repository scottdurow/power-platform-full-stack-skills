# Web API authoring (advanced fast path)

**VERIFIED 2026-06-03 end-to-end on BizAppsSummit env** — entire custom-tool authoring loop (prompt + grounding + widget + activation) can be done via pure Dataverse Web API. No PA Studio Lexical editor. No Save & Publish button click. ~11 seconds for the full 7-step CREATE chain.

> **When to use this path:** scripted/repeatable provisioning, ALM migrations between environments, bulk tool creation, or when you specifically want to bypass the PA Studio UI. **When to NOT use it:** ad-hoc prompt edits — the Lexical editor (Phase 1) is faster for that.
>
> **Browser is still allowed for testing the published prompt.** This path is for *authoring*, not for skipping QA.

---

## The 7-step CREATE chain

```
1. POST /msdyn_aimodels                       — create model
2. POST /msdyn_aiconfigurations  (Training)   — create training parent
3. POST /msdyn_aiconfigurations  (Run Config) — create v1 with prompt body
4a. POST .../msdyn_aiconfigurations(<train>)/Train
4b. POST .../msdyn_aiconfigurations(<runCfg>)/PublishAIConfiguration
    └─ side effect: sets _msdyn_activerunconfigurationid_value on parent aimodel
5. POST /mcpresources                         — create UI shell
6. POST /mcpresourcecontents                  — store widget HTML in `text`
7. POST /mcptools                             — register tool with Meta JSON
```

Working end-to-end script: [`scripts/exp_07_create_tool.ps1`](https://github.com/scottdurow/BizAppsSummitDemo/blob/main/model-driven-app/scripts/exp_07_create_tool.ps1) (BizAppsSummit demo repo). Cleanup helper: `scripts/exp_cleanup_apidemo.ps1`.

---

## Schema reference

```
mcpserver (1 per Custom MCP App)
  ├─ MCPServer nav
  │   └─ mcpresource (UI shell, 1 per tool with widget)
  │        └─ MCPResource nav
  │            └─ mcpresourcecontent (widget HTML in `text`)
  └─ MCPServer nav
      └─ mcptool (tool registration; Meta JSON wires aimodel + ui.resourceUri)
          ├─ CustomAPI → msdyn_PrettyPredict (managed dispatcher, shared)
          └─ Meta.aibuilder.aimodel → msdyn_aimodel.msdyn_aimodelid

msdyn_aimodel (msdyn_name = same string as Meta.aibuilder.aimodel reference)
  ├─ msdyn_TemplateId → msdyn_aitemplate (GptPowerPrompt; managed, shared across envs)
  └─ msdyn_activerunconfigurationid → msdyn_aiconfiguration (Run Config) ← POLYMORPHIC

msdyn_aiconfiguration (Training, msdyn_type=190690000) — parent, customconfiguration NULL
   └─ msdyn_TrainedModelAIConfigurationPareId
msdyn_aiconfiguration (Run Config, msdyn_type=190690001) — holds prompt body in msdyn_customconfiguration
```

---

## Shared infra GUIDs (env-specific — discover by name in target env)

| Artefact | Discovery query |
|---|---|
| `mcpserver` for your app | `GET /mcpservers?$filter=name eq '<prefix>_<AppLogicalName>_MCPServer'` |
| `msdyn_aitemplate` (GptPowerPrompt) | `GET /msdyn_aitemplates?$filter=msdyn_uniquename eq 'GptPowerPrompt'` |
| `customapis` (msdyn_PrettyPredict) | `GET /customapis?$filter=uniquename eq 'msdyn_PrettyPredict'` |

Cache these once per env — they're stable.

---

## Navigation property names (lookup → @odata.bind)

**CRITICAL:** OData @odata.bind names are PascalCase navigation property names, NOT the lookup logical names. You cannot derive them reliably from `AttributeDefinitions` or `ManyToOneRelationships` alone — they are missing for polymorphic and some 1:N lookups. **Source of truth = EDM `$metadata` XML** (`GET /$metadata`, parse `<NavigationProperty>` nodes).

| Target lookup | Use this @odata.bind name |
|---|---|
| `msdyn_aimodel.msdyn_templateid` | `msdyn_TemplateId@odata.bind` |
| `msdyn_aiconfiguration.msdyn_aimodelid` | `msdyn_AIModelId@odata.bind` |
| `msdyn_aiconfiguration.msdyn_trainedmodelaiconfigurationpareid` | `msdyn_TrainedModelAIConfigurationPareId@odata.bind` |
| `mcptool.mcpserverid` | `MCPServer@odata.bind` |
| `mcptool.customapiid` | `CustomAPI@odata.bind` |
| `mcpresource.mcpserverid` | `MCPServer@odata.bind` |
| `mcpresourcecontent.mcpresourceid` | `MCPResource@odata.bind` |
| `msdyn_aimodel.msdyn_activerunconfigurationid` | **POLYMORPHIC — no nav prop, no direct PATCH possible. Use `PublishAIConfiguration` bound action.** |

---

## Step-by-step payloads

All examples assume:

```powershell
$dv  = 'https://<org>.crm.dynamics.com'
$tok = (Get-Content .tmp_token.txt -Raw).Trim()   # az account get-access-token --resource $dv
$h = @{
  Authorization      = "Bearer $tok"
  'OData-MaxVersion' = '4.0'
  'OData-Version'    = '4.0'
  'Prefer'           = 'return=representation'    # CRITICAL — returns new GUID in one round trip
}
```

### Step 1 — POST `/msdyn_aimodels`

```json
{
  "msdyn_name": "<toolUnique>",                                       // matches Meta.aibuilder.aimodel
  "msdyn_TemplateId@odata.bind": "/msdyn_aitemplates(<gptPowerPromptId>)"
}
```

Returns `msdyn_aimodelid`.

### Step 2 — POST `/msdyn_aiconfigurations` (training parent)

```json
{
  "msdyn_name": "<toolUnique>_Training_<timestamp>",
  "msdyn_AIModelId@odata.bind": "/msdyn_aimodels(<modelId>)",
  "msdyn_type": 190690000
}
```

Initial state: `statecode=0/statuscode=0` (Draft/Draft).

### Step 3 — POST `/msdyn_aiconfigurations` (run config with prompt body)

```json
{
  "msdyn_name": "<toolUnique>_v1_<timestamp>",
  "msdyn_AIModelId@odata.bind": "/msdyn_aimodels(<modelId>)",
  "msdyn_TrainedModelAIConfigurationPareId@odata.bind": "/msdyn_aiconfigurations(<trainingId>)",
  "msdyn_type": 190690001,
  "msdyn_customconfiguration": "<JSON-string of prompt body>"
}
```

Prompt body shape (the value of `msdyn_customconfiguration`):

```json
{
  "version": "GptDynamicPrompt-2",
  "prompt": [
    { "type": "literal", "text": "Say hello in one sentence to " },
    { "type": "inputVariable", "id": "PersonName" },
    { "type": "literal", "text": ". Return only JSON {\"greeting\":\"…\"}." }
  ],
  "definitions": {
    "inputs": [
      { "id": "PersonName", "text": "PersonName", "type": "text", "quickTestValue": "World" }
    ],
    "formulas": [],
    "data": [],
    "output": {
      "formats": ["json"],
      "jsonSchema": {
        "type": "object",
        "properties": { "greeting": { "type": "string" } },
        "required": ["greeting"]
      }
    }
  }
}
```

For Dataverse-grounded prompts, add KS pills under `definitions.data` (see existing tools' `msdyn_customconfiguration` for the exact shape — `dataSource`, `entityName`, `attributes[]`, `filter{}`, `topN`).

### Step 4a — Train

```
POST /msdyn_aiconfigurations(<trainingId>)/Microsoft.Dynamics.CRM.Train
Body: { "version": "1.0.0" }
```

Required params (from EDM): `version` (`Edm.String`), optional `source` (`Edm.String`). Returns `{"operationStatus":"Success",...}`. Flips training state to `2/6` (Inactive/Trained) within ~1 s.

### Step 4b — PublishAIConfiguration

```
POST /msdyn_aiconfigurations(<runConfigId>)/Microsoft.Dynamics.CRM.PublishAIConfiguration
Body: { "version": "1.0.0" }
```

Required param: `version` (`Edm.String`). Returns `{"operationStatus":"InProgress",...}`. Poll the parent aimodel — `_msdyn_activerunconfigurationid_value` populates and the run-config state flips to `2/7` (Inactive/Published) within ~3 s.

> **The actions also handle iteration numbers (`msdyn_majoriterationnumber`, `msdyn_minoriterationnumber`) and the timestamped run-config rename automatically — do not set these manually on POST.**

### Step 5 — POST `/mcpresources`

```json
{
  "uri": "ui://<toolName>/customux",
  "name": "<toolName>_MCPResource",
  "MCPServer@odata.bind": "/mcpservers(<mcpServerId>)"
}
```

### Step 6 — POST `/mcpresourcecontents`

```json
{
  "uri": "ui://<toolName>/customux",
  "name": "<toolName>_MCPResourceContent",
  "MCPResource@odata.bind": "/mcpresources(<resourceId>)",
  "text": "<full widget HTML — UTF-8>"
}
```

Column is `text`, not `content` — using `content` returns `0x80060888`.

### Step 7 — POST `/mcptools`

```json
{
  "name": "<toolName>",
  "title": "<toolUnique>",
  "description": "<one-liner that the agent reads>",
  "httpmethod": 1,
  "annotations": "{\"readOnlyHint\":true}",
  "Meta": "<JSON-string: {aibuilder/type,aibuilder/aimodel,ui{resourceUri,prefersBorder}}>",
  "inputschema": "<JSON-string: standard PA Studio prompt-tool input shape>",
  "outputschema": "<JSON-string: jsonSchema of returned object>",
  "MCPServer@odata.bind": "/mcpservers(<mcpServerId>)",
  "CustomAPI@odata.bind": "/customapis(<msdynPrettyPredictId>)"
}
```

The standard `inputschema` for a prompt-backed tool with input variable `PersonName`:

```json
{
  "type": "object",
  "properties": {
    "Target":  { "type": "string", "description": "Target entity reference. Format: 'msdyn_aimodel(<modelId>)'.",
                 "x-ms-bound-entity": "msdyn_aimodel", "x-ms-customapi-paramtype": "entityReference" },
    "version": { "type": "string", "description": "Required request parameter for msdyn_PrettyPredict.", "default": "2.0" },
    "request": { "type": "string", "description": "Serialized JSON: {\"PersonName\":\"…\"}", "x-ms-customapi-paramtype": "entity" },
    "source":  { "type": "string", "default": "{\"consumptionSource\":\"PowerApps\",\"partnerSource\":\"PowerApps.CustomMcpTool\",\"consumptionSourceVersion\":\"1.0\"}" }
  },
  "required": ["Target","version","request","source"]
}
```

The `Meta` JSON:

```json
{
  "aibuilder/type":    "prompt",
  "aibuilder/aimodel": "<modelId>",
  "ui": { "resourceUri": "ui://<toolName>/customux", "prefersBorder": true }
}
```

---

## OData / PowerShell gotchas

| Gotcha | Fix |
|---|---|
| ManyToOneRelationships metadata MISSES polymorphic lookups | Parse `$metadata` XML — enumerate `<NavigationProperty>` nodes under the EntityType |
| `_msdyn_activerunconfigurationid_value` PATCH fails with `0x80060888 "Use Navigation properties instead"` | Don't PATCH. Call `PublishAIConfiguration` bound action — the platform sets the lookup as a side effect |
| `msdyn_majoriterationnumber` / `msdyn_minoriterationnumber` on POST → `400 BadRequest` from AI Builder plugin | Omit them. Train/Publish actions set them |
| EntityDefinitions URL rejects `startswith()` | Pull all `EntityDefinitions` + filter client-side |
| PS7 `$_.Exception.Response.GetResponseStream()` returns nothing | Use `$_.ErrorDetails.Message` instead |
| PowerShell `ConvertTo-Json` doesn't guarantee hash key order | Either build JSON literally as a string OR use `[ordered]@{}` |
| `Prefer: return=representation` returns full new record incl. new GUID | Always set it on POST — saves a follow-up GET |
| OData property names in payload bodies must be **lowercase** logical name (`msdyn_type`, `msdyn_name`) | Casing matters; capitalised will silently drop |
| @odata.bind nav prop names are **PascalCase** | Always derive from EDM metadata |

---

## Verification queries (post-CREATE)

```powershell
# 1. Confirm aimodel + active run config
GET /msdyn_aimodels(<modelId>)?$select=msdyn_name,_msdyn_activerunconfigurationid_value

# 2. Confirm published state on run config
GET /msdyn_aiconfigurations(<runCfgId>)?$select=statecode,statuscode,msdyn_majoriterationnumber

# 3. Confirm mcptool registered
GET /mcptools(<toolId>)?$select=name,title,Meta,inputschema,outputschema

# 4. Confirm widget content stored
GET /mcpresourcecontents(<contentId>)?$select=uri,name,text
```

After CREATE, the new tool appears in PA Studio's **MCP Apps tab** immediately. No `PublishAllXml` needed — the records are runtime data, not customisation metadata.

---

## What this path does NOT (yet) cover

- **`Microsoft.Dynamics.CRM.QuickTest`** — same bound action exists on `msdyn_aiconfigurations`, params `version`/`request`/`source`. Initial probes accept `version="2.0"` but reject every tried `request` shape with `InvalidPredictionInput: 'PersonName' was expected to be a text input variable but was not found in the input.` Likely needs a different `definitions.inputs[]` shape in the prompt body, or a different envelope on `request`. Use PA Studio's QuickTest button (Phase 1) or the deployed tool via M365 Copilot (Phase 5) for verification until this is solved.
- **First-time MCP server registration** — assumes the `mcpserver` row already exists from a one-time PA Studio app creation. Creating the parent `mcpserver` programmatically is unverified.
- **Knowledge-source pill wiring** — straightforward extension of the `msdyn_customconfiguration` JSON. Copy the `definitions.data[]` shape from an existing grounded tool (e.g. `issue_triage`).

---

## When to choose this path vs. Phase 1–4 (PA Studio)

| Scenario | Recommended path |
|---|---|
| Single ad-hoc prompt or widget edit | PA Studio (Phases 1, 3) |
| First time on a new tool, still exploring shape | PA Studio + QuickTest |
| Bulk create N tools from a spec | Web API |
| Promote tool definitions across envs (Dev → Test → Prod) | Web API (replay the chain) |
| Tear-down / cleanup after experiments | Web API (`exp_cleanup_apidemo.ps1` pattern) |
| Schema is complex and you want it under source control | Web API (script is canonical source) |
