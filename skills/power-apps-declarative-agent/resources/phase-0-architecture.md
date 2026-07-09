# Phase 0 — Identify the host app + pick the architecture

> **Reference for:** The [`power-apps-declarative-agent`](../SKILL.md) skill.
>
> **What this covers:** The two decisions you must make BEFORE you author anything — (1) which Power Apps Custom MCP App is the host, and (2) whether the user actually needs a custom tool or whether the built-in CRUD tools are enough. Then, if a custom tool IS needed, how to pick a grounding strategy that respects the prompt-tool's real-world limits.

This phase is read-only. You don't change anything in PA Studio or Dataverse — you just answer four questions so the next six phases don't get re-done.

---

## Step 1 — Identify the host app

Every custom tool lives inside a Power Apps **Custom MCP App** (the model-driven container that exposes the MCP endpoint, the MCP Apps tab, and the table list the agent can read/write). You need its identity before you can do anything else.

Ask the user (or confirm from their answer):

1. **Power Platform environment URL** — `pac org who` shows the active one. Confirm it matches the user's intent before continuing.
2. **Which Custom MCP App?** — display name and `appId`. If they only know the display name, look it up:

   ```sql
   SELECT name, appmoduleid, uniquename
   FROM   appmodule
   WHERE  contains(name, '<partial display name>')
   ```

   (Run via `mcp_microsoft_dat_read_query`.) Confirm the `appmoduleid` GUID with the user.
3. **Solution prefix** — needed for the deterministic tool `fullname` (`<AgentName>_<solutionPrefix>_<appLogicalName>_<toolname>`, see [Phase 4](phase-4-publish.md)). Get it from the unmanaged solution that owns the app, or ask.
4. **Declarative agent name** — the friendly name the user will install in M365 Copilot. This is part of the `fullname` and is often (but not always) the same as the app display name.

Record all four in workflow state so later phases don't have to re-discover them.

---

## Step 2 — Decide: custom tool, or just built-in CRUD?

The biggest leverage you have on this skill is **not building a custom tool when the built-in CRUD tools already do the job.** Custom tools cost a Save & Publish + agent re-export + new chat conversation per change; built-in CRUD costs nothing because it's already there.

Use this decision table:

| Need | Use | Why |
|---|---|---|
| "Let the user create / view / edit a record of any table the app exposes" | Built-in CRUD (`create_record` / `view_record` / `edit_record`) | Platform renders the HITL form widget in chat; zero custom code |
| "Let the user list / filter a table" | Built-in CRUD (`view_data`) | Platform renders the standard grid widget in chat |
| "Pick a value from a lookup with autocomplete" | Built-in CRUD (`search_lookup_data`) | Already wired into the HITL form widget |
| "Show a *domain-specific* card that summarises or aggregates data the agent can't get from a single record/list" | **Custom tool** | Built-in tools can't shape custom JSON or render bespoke HTML |
| "Run AI reasoning over multiple records and propose an action" (e.g. triage issues + suggest severity) | **Custom tool** | The prompt body is where this reasoning happens |
| "Show a dashboard with several KPI tiles + a sortable grid + an in-widget HITL action" | **Custom tool with widget** | A widget is the only way to render rich, interactive chat-side UI |

**Gate:** if the user's request is fully satisfied by the built-in CRUD column, skip directly to [Phase 4](phase-4-publish.md) (first-time agent deploy). You do not need Phases 1, 2, or 3.

---

## Step 3 — If you need a custom tool: pick a grounding strategy

The custom-tool prompt is an AI Builder prompt with a Lexical body, knowledge-source pills, input parameters, and a strict JSON output. Before you author it, decide HOW the data will get into the prompt — because the prompt-tool has real-world limits that quietly destroy naive designs.

### What the prompt-tool is good at

- **Simple reasoning over simple, pre-filtered, single-table data.** Pick top-N issues by severity, propose an assignee, classify a record, summarise a short list.
- **Returning a strict JSON shape the widget can render.** The prompt is the contract between the agent and the widget — see [Phase 1](phase-1-prompt.md).

### What the prompt-tool is bad at

- **Filtering large tables in the prompt body.** The model second-guesses filters, drops conditions, and hallucinates results.
- **Walking relationships.** "Show me all tasks of all milestones of project X" is not reliable in the prompt — the model loses related rows or mixes them up.
- **Processing more than ~30 records by default.** The knowledge source surfaces a configurable cap in the Settings tab of the prompt. Default is **30**, max is **1000**. Above this the prompt silently truncates, the model only sees a slice, and the output is wrong but plausible.
- **Aggregating across many records.** The model isn't a SQL engine — counts, sums, and group-bys done in the prompt are unreliable.

### Strategy A — Prompt-driven grounding (the simple case)

Use this when:

- One table, one filter (typically by an input parameter)
- The expected result set fits comfortably under 30 records (or under 1000 if you raise the Settings cap)
- The model only needs to reason record-by-record (classify, score, summarise, propose)

Wiring: a single Dataverse knowledge-source pill on the prompt → filter attribute bound to an input parameter → attribute pills for every column the prompt reads. See [Phase 2](phase-2-grounding.md).

### Strategy B — Pre-computed grounding (the complex case)

Use this when ANY of the following are true:

- Multiple related tables need to be joined
- The expected result set exceeds the 1000-record cap or aggregations are needed
- The widget shows complex KPIs or grids that change as the user interacts
- The "AI judgement" can be done once per record at write time, NOT every time the agent runs

Pattern:

1. **Pre-compute the AI judgement in Dataverse.** Use a **prompt column** (formula column backed by an AI Builder prompt) on the base table to compute the per-record AI output ahead of time. The judgement runs whenever the row is created/updated, the result lives in the column, and the agent never has to re-do it.
2. **Keep the tool prompt tiny.** Its only job is to return a small scorecard (e.g. project name, header KPIs, the input parameter echoed back) and the widget renders everything else.
3. **Let the widget fetch the bulk data via `load_data`.** The widget calls `app.callServerTool({ name: 'load_data', arguments: { fetchXml } })` with FetchXml that selects the pre-computed AI columns plus the raw fields it needs. This bypasses the 30/1000 record limit entirely — `load_data` is paged at the FetchXml level, not the prompt level. See [Phase 3 `load_data`](phase-3-widget.md#load_data--subsequent-pages--custom-fetchxml).
4. **Aggregate counts client-side or via filtered count queries.** For KPI rollups, issue one count-only filtered FetchXml per bucket and read `_meta.totalResultCount` — `load_data` does NOT surface aggregate-grouped rows directly.

This pattern shifts the work from "agent re-runs an expensive prompt every chat turn" to "Dataverse computed it once at write time and the widget reads it instantly". Latency drops, accuracy goes up, and the user gets a richer UX.

### Hybrid

You can mix the two strategies in one tool: the prompt does light reasoning on a small KS-grounded result set and the widget does heavy data loading via `load_data` for the grid below it. This is the typical shape for dashboard-style widgets.

---

## Step 4 — Record decisions in workflow state

Before moving to Phase 1, capture:

- Environment URL + `appmoduleid` + solution prefix + declarative agent name
- Whether this work needs a custom tool at all (if no → skip to Phase 4)
- If yes: grounding strategy (A, B, or hybrid)
- If Strategy B: which Dataverse prompt columns must exist on which tables before the tool can be authored

If Strategy B requires new Dataverse schema (prompt columns, new tables, new columns), pause and route the user to the `dataverse-solution-web-api` skill to create those first — then resume Phase 1 once they exist.

---

## Common mistakes this phase prevents

| Mistake | Cost | Prevention |
|---|---|---|
| Authored a custom tool for what built-in `create_record` already does | A full Phase 1→7 cycle for nothing | Step 2 decision table |
| Tool prompt tries to filter 5000 issues to "top 10 critical" | Silent truncation at 30/1000, wrong results, hours of "why is the answer wrong?" debugging | Step 3 Strategy B + Settings tab cap |
| Tool prompt tries to walk `project → milestones → tasks` | Related rows missing or mixed up | Step 3 Strategy B with pre-computed prompt column + `load_data` |
| Built the widget before the prompt's JSON shape is fixed | Widget reads `sc.x` that the prompt never returns; silent empty render | Author prompt first, lock JSON shape, then widget |
| Picked the wrong host app and authored a tool the agent can't see | Re-author in correct app | Step 1 — confirm `appmoduleid` with the user |
