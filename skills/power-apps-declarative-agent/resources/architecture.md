# Architecture — how the pieces fit together

Five artefacts have to be in the right place for the end-to-end loop to work. They sit in three different systems and they don't all change together. Knowing which artefact controls what is the single most useful piece of context for every other phase of this skill.

```text
┌─ M365 Copilot ──────────────────────────────────────────────────────────────┐
│  User prompt ─▶ Declarative Agent (e.g. "Zava Construction")                │
│                                                                             │
│   Declarative Agent ZIP (uploaded once via Teams Admin Center)              │
│      declarativeAgent.json:                                                 │
│        • agent display name + instructions                                  │
│        • list of tool `fullname`s + descriptions  ◄── manifest layer        │
│        (NO prompt body, NO widget HTML, NO Dataverse schema)                │
│                                                                             │
│                          │ "call tool <fullname>"                           │
└──────────────────────────┼──────────────────────────────────────────────────┘
                           │  MCP call — server-side; NOT visible
                           │  in browser network trace
┌──────────────────────────▼──────────────────────────────────────────────────┐
│  Power Apps Custom MCP App  (runtime)                                       │
│   https://<env>.environment.api…/appagents/apps/<appId>/mcp                 │
│                                                                             │
│  Built-in tools (always present, no authoring):                             │
│   view_record · edit_record · create_record · view_data · _save_record ·    │
│   search_lookup_data · load_data                                            │
│   → platform renders standard HITL form/grid widgets in chat                │
│                                                                             │
│  Custom tools (one per row in `msdyn_aiconfigurations`):                    │
│   ┌─ AI prompt tool ─────────────────────────────────────────────────────┐  │
│   │  Lexical paragraphs (the natural-language instructions)              │  │
│   │  + Knowledge-source pills (table + filter attribute + input param)   │  │
│   │  + JSON output schema                                                │  │
│   │  + Input / output parameter declarations                             │  │
│   └──────────────────────────────────────────────────────────────────────┘  │
│   + (optional) widget HTML in `mcpresourcecontent.text`                     │
└──────────────────────────┬──────────────────────────────────────────────────┘
                           │  Dataverse Web API
┌──────────────────────────▼──────────────────────────────────────────────────┐
│  Dataverse                                                                  │
│                                                                             │
│   mcpserver         (one row per MCP App)                                   │
│      │                                                                      │
│      ├── mcptool    (one row per custom tool — name, description)           │
│      │                                                                      │
│      └── mcpresource  (one row per UI resource attached to a tool)          │
│             │                                                               │
│             └── mcpresourcecontent  (text column holds the widget HTML)     │
│                                                                             │
│   msdyn_aiconfigurations  (one row per Save & Publish of the prompt;        │
│                            newest by createdon DESC is the active one)      │
│                                                                             │
│   <your business tables>  (zava_project, zava_issue, … — the data           │
│                            the tools read and write)                        │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Which artefact controls what?

| If you want to change… | Edit this artefact | In this system | Storage |
|---|---|---|---|
| The agent's display name, description, conversation starters | `declarativeAgent.json` in the agent ZIP | Local file → Teams Admin Center | Agent app catalog |
| Which tools the agent knows about | `actions[].fullname` in `declarativeAgent.json` | Local file → Teams Admin Center | Agent app catalog |
| When the agent decides to call a tool | `instructions` in `declarativeAgent.json` | Local file → Teams Admin Center | Agent app catalog |
| What data a custom tool fetches and how it shapes the JSON | The Lexical prompt body (Modify dialog) | PA Studio → Save & Publish | `msdyn_aiconfigurations` row |
| Which Dataverse table a custom tool reads + which column it filters on | The knowledge-source pill (Modify dialog) | PA Studio → Save & Publish | `msdyn_aiconfigurations` row |
| What the chat-side custom card looks like | Widget HTML file | Local file → [`scripts/deploy-widget.ps1`](../scripts/deploy-widget.ps1) | `mcpresourcecontent.text` |
| What records exist (CRUD on business data) | The records themselves | M365 chat (built-in CRUD widgets) or the widget's own HITL flow | Your business tables |

## What the declarative agent ZIP does NOT contain

- ❌ The custom tool **prompt body** — lives in `msdyn_aiconfigurations`, served live on every tool call. Edit and re-publish in PA Studio; agent picks it up without re-upload.
- ❌ The **widget HTML** — lives in `mcpresourcecontent.text`, fetched live (subject to M365's iframe cache). PATCH via [`scripts/deploy-widget.ps1`](../scripts/deploy-widget.ps1); agent picks it up on the next new chat conversation.
- ❌ The **Dataverse schema** — built-in CRUD tools introspect the schema live from the published Custom MCP App on every call.

This is why most edits do **NOT** require a re-export of the agent ZIP — see the redeploy matrix in [`SKILL.md`](../SKILL.md#change-type--redeploy-action-matrix).

## Eight facts that drive every other decision

1. The declarative agent ZIP uploaded to M365 contains the agent's instructions and the list of tools it can call. The agent knows each tool only by its `fullname` and its description — it does NOT see the prompt body.
2. **Built-in tools are present the moment the agent ZIP is uploaded** — no custom-tool authoring required. `view_record` / `edit_record` / `create_record` / `view_data` / `_save_record` / `search_lookup_data` / `load_data` all work against any table the Custom MCP App exposes, with the platform rendering standard HITL widgets in chat.
3. **Custom tools are an optional extension.** Their `fullname` follows `<AgentName>_<solutionPrefix>_<appName>_<toolname>` and is deterministic.
4. The **custom tool prompt** lives inside the Power Apps Custom MCP App (Lexical paragraphs in the Modify dialog) as a row in `msdyn_aiconfigurations`. This decides what data is fetched and how the JSON is shaped.
5. **Dataverse grounding** is a knowledge source pill: "use table X, filtered by attribute Y = input param Z". The filter is applied automatically — do NOT also add it in the prompt.
6. The **custom widget** is HTML stored in `mcpresourcecontent.text` (note the column is `text`, not `content`). It receives a scorecard (`sc`) shaped by the prompt's JSON-output section and can call sibling tools (built-in CRUD included) via `app.callServerTool({ name, arguments })` or `app.sendMessage({...})`.
7. **HITL** for custom flows happens entirely inside the widget. A button calls `edit_record` to open a review form, then `_save_record` to commit. For built-in CRUD, the platform's chat-side form does the same thing automatically.
8. **All MCP traffic from M365 → Power Apps is server-side.** It will NOT appear in the browser network trace. Verify writes by querying Dataverse directly via `mcp_microsoft_dat_read_query`.
