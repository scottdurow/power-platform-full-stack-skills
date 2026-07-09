---
name: power-apps-declarative-agent
description: Deploy a Power Apps Custom MCP App as a declarative agent into M365 Copilot, then optionally extend it with custom tools (Lexical prompt + Dataverse grounding + HTML widget + HITL writes). Covers initial agent export/upload, the built-in CRUD widgets users get for free, custom tool authoring (prompt + KS + widget), the redeploy decision matrix (when to re-export the ZIP vs. just PATCH the widget), Save & Publish, end-to-end testing, Developer-mode debugging, and Dataverse-side verification. Triggers on "declarative agent", "deploy declarative agent", "upload agent to m365", "teams admin center agent", "power apps mcp tool", "custom mcp app", "issue triage tool", "dataverse grounding", "knowledge source filter", "hitl edit_record", "_save_record", "scorecard", "widget", "save and publish", "developer mode", "lexical prompt".
user-invocable: true
---

# Power Apps Declarative Agent — Custom MCP App Tool Skill

Deploy a Power Apps Custom MCP App as a declarative agent into M365 Copilot, then optionally extend it with custom MCP tools. Lifecycle: export the agent ZIP, upload via Teams Admin Center, use the built-in CRUD widgets out of the box, and — when you need more — author custom tools (Lexical prompt + Dataverse grounding + HTML widget + HITL writes), Save & Publish, test, debug, and verify.

## The two layers of capability

| Layer | What it gives users | What you author | Where it lives |
|---|---|---|---|
| **Built-in CRUD tools** (present once the agent ZIP is uploaded) | `view_record` / `edit_record` / `create_record` / `view_data` / `_save_record` / `search_lookup_data` on any table the Custom MCP App exposes. The platform renders standard HITL form/grid widgets in chat. | Nothing — the platform provides these. | Power Apps Custom MCP App runtime |
| **Custom MCP tools** (optional, layered on top) | Domain-specific flows the built-in CRUD can't express (e.g. "triage all open issues for project X and propose severity + assignee"). | Lexical prompt + Dataverse knowledge-source pills + (optionally) a widget HTML. | `msdyn_aiconfigurations` rows + `mcpresourcecontents` rows in Dataverse |

A user can get real value with **zero** custom-tool authoring. The built-in CRUD path works the moment the agent ZIP is installed.

**Architecture detail** — ASCII diagram, the artefact-control table ("if you want to change X, edit Y in system Z"), and the eight facts that drive every decision: [`resources/architecture.md`](resources/architecture.md).

**Custom-vs-built-in decision + prompt-tool limits** (30/1000-record cap, when to pre-compute via Dataverse prompt columns instead): see [Phase 0](resources/phase-0-architecture.md). **Run Phase 0 first** — it tells you whether you need any of Phases 1–3 at all.

---

## CRITICAL RULES — punch-list

These rules apply at all phases. Full text, wire contracts, and rationale for each rule: [`resources/critical-rules.md`](resources/critical-rules.md).

1. The agent never sees the tool prompt — only the `fullname` + description. Phase 4 instructions must spell out WHEN to call and HOW to derive input.
2. Tool `fullname` is deterministic: `<AgentName>_<solutionPrefix>_<appLogicalName>_<toolname>`.
3. Dataverse grounding goes in a KS pill, not in prompt text — duplicating causes double-filtering.
4. Save & Publish must commit — verify Save button shows `aria-disabled="true"`. Newest `msdyn_aiconfigurations` by `createdon DESC` is the active one.
5. Chat-side HITL surfaces (`view_record`/`edit_record`/`create_record`/`view_data`) MUST be triggered via `app.sendMessage({…})` (object, not string). `app.callServerTool` returns metadata silently and never renders the chat form.
6. For UPDATE always do two-step `edit_record` → `_save_record`. Never trust agent-supplied GUIDs — LLMs hallucinate them.
7. `_save_record` CREATE needs `recordId: ''`, `contractVersion: '1.0.0'`, full `fields[]` metadata with `value: null`, values inside `fieldDecisions[].finalValue`, lookups as `{ value, label, tableName }`, picklists as integer codes.
8. AI Builder prompt-tool JSON is at `result.content[0].text` (strip ```json fences), NOT `result.structuredContent`. Widget `ontoolresult` MUST fall back to text.
9. MCP traffic from M365 → Power Apps is server-side — invisible in the browser network trace. Debug via Developer-mode Activity panel; verify writes via `mcp_microsoft_dat_read_query`.
10. M365 caches widget HTML by tool-content hash. Only a **new chat conversation** busts it — not `?cb=…`, not page reload.
11. Re-export + Teams Admin Center re-upload is only needed when the agent manifest changes (new/removed tool, instruction edit). Prompt-only and widget-only edits skip this entirely. Re-upload path: Teams Admin Center → app detail → "Upload file" under "New version" (four other paths look right but fail).
12. Never hand-edit `ai-plugin.json` to register a tool. Download a fresh agent ZIP from Power Apps Studio after tool changes and only hand-edit `declarativeAgent.json` for agent-level instructions.
13. Option-set columns store integers; enumerate every code as a named constant in widget JS or rows render with the wrong badge.
14. **Use [`scripts/deploy-widget.ps1`](scripts/deploy-widget.ps1) for every `mcpresourcecontent` PATCH** — PowerShell 5.1 mangles UTF-8 round-trips and truncates JSON above ~80KB.
15. `mcpresourcecontents` body column is `text`, not `content`.
16. Persist phase/todo state via the `workflow-state` skill.
17. Do not narrate steps before executing them.
18. Confirm before destructive ops (Save & Publish on a live agent, manifest replacement, `_save_record` against production rows).

---

## Change-type → redeploy action matrix

Single most common failure: doing the wrong amount of redeploy work. Match what changed to this matrix.

| What changed | PA Studio Save & Publish? | Re-export agent ZIP + re-upload? | M365 user action |
|---|:---:|:---:|---|
| Nothing yet — first deploy of the agent | n/a | **YES (initial upload)** | Install agent in M365 Copilot |
| New custom tool added | **YES** | **YES** | Remove + re-add the agent |
| Custom tool removed | **YES** | **YES** | Remove + re-add the agent |
| Declarative agent instructions changed | n/a | **YES** | Remove + re-add the agent |
| Dataverse schema change a tool depends on | **YES** | **YES if a new tool was added or the agent's table list changed**; otherwise **NO** | New chat conversation |
| Custom tool prompt body edited (Lexical, KS pills, JSON shape) | **YES** | **NO** — `fullname` unchanged | New chat conversation |
| Custom tool input/output parameters renamed | **YES** | **YES if agent instructions reference the old name**; otherwise **NO** | New chat conversation |
| Widget HTML only | **NO** | **NO** | New chat conversation |
| Widget HTML PATCHed but M365 still shows old version | **NO** | **NO** | **New chat conversation** (NOT page reload, NOT `?cb=…`) |

**Rules of thumb:**

- Manifest change (add/remove tool, edit instructions) → always re-export + re-upload + remove/re-add in M365.
- Prompt body only → Save & Publish + new chat conversation.
- Widget HTML only → run [`scripts/deploy-widget.ps1`](scripts/deploy-widget.ps1) + new chat conversation.
- A new chat conversation is the ONLY reliable widget cache-bust.

---

## Surface-agnostic comms — when to use each mechanism

A widget may be the **only** thing the user can see. The same tool result renders in the desktop
sidecar, on **mobile**, in **Outlook**, in **Teams**, and in **BizChat** — and in most of those there
is **no** co-located model-driven app or PCF and **no** top-frame listener. Design every widget to be
fully self-sufficient: fetch with `load_data` / `callServerTool`, commit with `create_record`, and
show success on its own. Treat `postMessage`-to-PCF and `Xrm.Copilot.sendPrompt` as progressive
enhancements that must degrade gracefully. Prefer full-screen display mode to avoid awkward scrolling.

The full **when-to-use / when-not** decision matrix — for MCP prompts, widgets, `callServerTool`,
`sendMessage`, `postMessage`, `Xrm.Copilot.sendPrompt`, Dataverse KS pills, and `load_data` /
`view_data` — is in [`resources/surface-comms.md`](resources/surface-comms.md). Read it before wiring
any comms between the agent, the widget, and an in-app control.

---

## Pre-flight checks

| # | Check | How to verify | If missing |
|---|---|---|---|
| 1 | PAC CLI authenticated to the right env | `pac org who` shows expected URL | `pac auth create --deviceCode` then `pac env select --environment <url>` |
| 2 | Dataverse MCP server connected | `mcp_microsoft_dat_*` tools listed | Configure the Dataverse MCP server for this workspace |
| 3 | Playwright MCP loaded | `mcp_playwright_browser_*` tools listed | Required for M365 Copilot testing |
| 4 | Node 18+ on PATH | `node --version` ≥ 18 | Only needed for the local `test-widget.ps1` harness |

For credentials, environment URLs, or any value not safe to put through tool calls, ask the user to type it directly in the terminal — never via `vscode_askQuestions`.

---

## Intent-based fast paths

Jump to the smallest scope that satisfies the request. Every path starts with [Phase 0](resources/phase-0-architecture.md) — confirm host app + decide custom-vs-built-in first.

| The user wants… | Phases to run | Re-export ZIP? | Reference |
|---|---|:---:|---|
| First-time deploy of the agent (built-in CRUD is enough) | Phase 0 → 4 | **YES (initial upload)** | [`phase-0-architecture.md`](resources/phase-0-architecture.md), [`phase-4-publish.md`](resources/phase-4-publish.md) |
| Tweak widget visuals or behaviour | Phase 3 + Phase 5 | **NO** | [`phase-3-widget.md`](resources/phase-3-widget.md), [`phase-5-test.md`](resources/phase-5-test.md) |
| Change a custom tool prompt or JSON shape | Phase 1 + Phase 5 | **NO** — fullname unchanged | [`phase-1-prompt.md`](resources/phase-1-prompt.md), [`phase-5-test.md`](resources/phase-5-test.md) |
| Add a new custom MCP tool to the app | Phases 0 → 7 | **YES** | All `phase-N-*.md` resources |
| Add a Dataverse table/column the tool reads | Phase 0 → schema migration (`dataverse-solution-web-api`) → Phases 1 → 7 | **YES if it requires a new tool**; otherwise NO | [`phase-0-architecture.md`](resources/phase-0-architecture.md), [`phase-2-grounding.md`](resources/phase-2-grounding.md) |
| Change the declarative agent's instructions | Phase 4 only + remove/re-add agent in Copilot | **YES** | [`phase-4-publish.md`](resources/phase-4-publish.md) |
| Tool returns wrong / truncated results above ~30 records | Phase 0 — reconsider grounding strategy (pre-compute via prompt column + `load_data`) | depends | [`phase-0-architecture.md`](resources/phase-0-architecture.md) |
| Script / bulk-create a tool, replay it across envs, or fully bypass PA Studio Lexical editor | [`web-api-authoring.md`](resources/web-api-authoring.md) — 7-step CREATE chain via Dataverse Web API | **YES if new tool, else NO** | [`web-api-authoring.md`](resources/web-api-authoring.md) |

---

## Phase overview

Not every phase runs every time — use the matrix above. The full 0 → 7 sequence is for adding a brand-new custom tool; widget-only edits skip 1, 2, and 4; first-time deploy without custom tools is essentially Phase 0 → 4 → 5.

| Phase | Name | What you do | Reference |
|:---:|---|---|---|
| **0** | Identify app + pick architecture | Confirm Power Platform env + host Custom MCP App (`appmoduleid`, solution prefix, declarative agent name). Decide built-in CRUD vs custom tool. If custom: pick grounding strategy (prompt-driven KS pill for ≤30 records, pre-computed via Dataverse prompt column + `load_data` for complex / large / related data). | [`phase-0-architecture.md`](resources/phase-0-architecture.md) |
| **1** | Prompt | Open the host app in PA Studio → **MCP Apps tab** → create / edit the tool. Author the Lexical prompt: REQUIRED input, KS pills, strict JSON, empty-result fallback. Save & Publish. | [`phase-1-prompt.md`](resources/phase-1-prompt.md) |
| **2** | Grounding | Same MCP Apps tab — wire the Dataverse KS pill: table, filter attribute, filter input param, attribute pills. Raise the record cap in the Settings tab (default 30, max 1000) if your strategy is prompt-driven on a larger set. | [`phase-2-grounding.md`](resources/phase-2-grounding.md) |
| **3** | Widget | Generate widget HTML against the prompt's locked JSON shape. **Test locally** via `scripts/test-widget.ps1` with sample JSON in `<widget>/test-data/` before deploying. First-time widget attach: add via the MCP Apps tab UI. Subsequent edits: PATCH via [`scripts/deploy-widget.ps1`](scripts/deploy-widget.ps1). `app.sendMessage` for chat-side HITL; `app.callServerTool` for direct `_save_record`, `load_data`, and background fetches. | [`phase-3-widget.md`](resources/phase-3-widget.md) |
| **4** | Publish & wire | Save & Publish the app. Export the agent ZIP. Update manifest with deterministic `fullname` AND explicit "WHEN + HOW to derive input" instructions. Re-upload via Teams Admin Center. Remove + re-add in M365. Skip when only the prompt or widget changed. | [`phase-4-publish.md`](resources/phase-4-publish.md) |
| **5** | Test in M365 | Start a **fresh chat conversation** (caching!). Happy path + empty-input fallback + bogus-input grounding-empty. Browser-automation via Playwright MCP. | [`phase-5-test.md`](resources/phase-5-test.md) |
| **6** | Debug | Developer mode → Activity panel: actual tool I/O. Browser network trace will NOT show MCP calls. | [`phase-6-debug.md`](resources/phase-6-debug.md) |
| **7** | Verify | Query Dataverse directly via `mcp_microsoft_dat_read_query`. Only reliable post-test check. | [`phase-7-verify.md`](resources/phase-7-verify.md) |

Before Phase 0: load `../workflow-state/SKILL.md`, initialise state persistence, update at every phase/todo change.

---

## Resources

| Resource | When to open |
|---|---|
| [`architecture.md`](resources/architecture.md) | First time on this skill; whenever it's unclear which artefact controls what |
| [`critical-rules.md`](resources/critical-rules.md) | Full text of every numbered rule above |
| [`troubleshooting.md`](resources/troubleshooting.md) | Top failure modes → fix table |
| [`checklist.md`](resources/checklist.md) | End-to-end pre-shipping checklist |
| [`phase-0-architecture.md`](resources/phase-0-architecture.md) | Identify host app; custom-vs-built-in decision; prompt-tool record caps (30/1000); pre-compute via Dataverse prompt columns + `load_data` |
| [`phase-1-prompt.md`](resources/phase-1-prompt.md) | Lexical authoring; paragraph structure [1]–[12]; Save & Publish |
| [`phase-2-grounding.md`](resources/phase-2-grounding.md) | KS pill wiring, filter binding, PA Studio Filter UI quirks |
| [`phase-3-widget.md`](resources/phase-3-widget.md) | Widget HTML, `App` SDK, **local test harness** (`test-widget.ps1`), full wire protocols for `view_data` / `load_data` / `edit_record` / `create_record` / `_save_record` / `app.sendMessage`; Playwright workarounds |
| [`phase-4-publish.md`](resources/phase-4-publish.md) | Save & Publish; agent manifest; Teams Admin Center re-upload (and 4 wrong paths); Blob-download interception |
| [`phase-5-test.md`](resources/phase-5-test.md) | Fresh-chat rule, cache-bust matrix, three test scenarios |
| [`phase-6-debug.md`](resources/phase-6-debug.md) | Developer Mode + Activity panel; live `app` introspection |
| [`phase-7-verify.md`](resources/phase-7-verify.md) | Dataverse `read_query` verification; option-set integer matching; UTF-8 PATCH verification |
| [`web-api-authoring.md`](resources/web-api-authoring.md) | **Advanced fast path.** Author / promote / bulk-create custom tools via pure Dataverse Web API (no PA Studio Lexical editor). Verified 7-step CREATE chain including the `Train` + `PublishAIConfiguration` bound actions that set the active run config |
| [`m365-graph-tools.md`](resources/m365-graph-tools.md) | **Beyond Dataverse.** Wiring M365/Graph capabilities into the agent — Outlook Mail (send report), User Profile (resolve recipient), Work IQ — and the "act, then report" orchestration pattern (autonomous vs HITL writes) |
| [`surface-comms.md`](resources/surface-comms.md) | **When to use each comms mechanism.** Decision matrix for prompt vs `load_data`, widget, `callServerTool`, `sendMessage`, `postMessage`-to-PCF, `Xrm.Copilot.sendPrompt`, and KS pills — and why the widget must be self-sufficient across mobile/Outlook/Teams/BizChat |

## Scripts

| Script | Purpose |
|---|---|
| [`deploy-widget.ps1`](scripts/deploy-widget.ps1) | **Canonical widget HTML deploy.** PATCHes `mcpresourcecontent.text`. Resolves env URL from `pac org who`, gets token via `az account get-access-token`, reads file as true UTF-8, serialises safely for any size, verifies round-trip. Use this for every widget-only edit — no Save & Publish, no agent ZIP work. |
| [`mcp-widget-lib.js`](scripts/mcp-widget-lib.js) | Canonical source of the shared widget library inlined into each widget's `tool.html` |
| [`test-harness.html`](scripts/test-harness.html) | Local test harness — loads `<widget>/tool.html` with mock MCP host APIs and sample payloads from `<widget>/test-data/` |
| [`test-widget.ps1`](scripts/test-widget.ps1) | Launches the harness via `npx http-server`. `-Widget <name>`, `-WidgetsDir <path>`, `-Port <n>`. Node 18+ required. |

## Related skills

- **`workflow-state`** — persist phase/todo state to disk; required by this skill.
- **`dataverse-solution-web-api`** — create Dataverse tables, columns, and relationships when a new tool needs schema not yet in place.
- **`dataverse-prerequisites`** — PAC CLI auth, Azure CLI token, and WhoAmI helpers.
- **`browser-automation`** — base Playwright MCP guidance for any browser-driven testing.
